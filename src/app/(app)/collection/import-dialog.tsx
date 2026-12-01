"use client"

import * as React from "react"
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react"
import { toast } from "sonner"

import { insertCollectibleClient, type StoredCollectible } from "@/lib/collectibles-client"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  COLLECTIBLE_IMPORT_COLUMNS,
  parseCollectibleSheet,
  type CollectibleImportResult,
  type CollectibleImportRow,
  type ImportParseError,
} from "@/lib/collectible-import"
import { formatMoney } from "@/lib/format"

const MAX_PREVIEW_ROWS = 8

const EXAMPLE_ROWS: Array<Array<string | number | null>> = [
  [
    "1993 Super Mario Kart (SNES)",
    "Video Games",
    "Near Mint",
    1,
    "1998-06-14",
    24.99,
    189.5,
    "USD",
    "Shelf A · Box 3",
    "045496830021",
    "yes",
    "Complete in box, manual included.",
    "Bought at a flea market in 1998.",
  ],
  [
    "Charizard Holo · Base Set",
    "Trading Cards",
    "Mint",
    2,
    "2019-11-02",
    120,
    890,
    "USD",
    "Binder 1 · Page 4",
    "",
    "no",
    "Shadowless print, sleeved since purchase.",
    "",
  ],
]

export function ImportDialog({
  open,
  onOpenChange,
  userId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
}) {
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const [fileName, setFileName] = React.useState("")
  const [isParsing, setIsParsing] = React.useState(false)
  const [isImporting, setIsImporting] = React.useState(false)
  const [isDownloading, setIsDownloading] = React.useState(false)
  const [isDragging, setIsDragging] = React.useState(false)
  const [rows, setRows] = React.useState<CollectibleImportRow[]>([])
  const [parseErrors, setParseErrors] = React.useState<ImportParseError[]>([])
  const [fileError, setFileError] = React.useState<string | null>(null)
  const [result, setResult] = React.useState<CollectibleImportResult | null>(null)

  function reset() {
    setFileName("")
    setRows([])
    setParseErrors([])
    setFileError(null)
    setResult(null)
    setIsParsing(false)
    setIsDragging(false)
  }

  async function handleFile(file: File | undefined) {
    if (!file) {
      return
    }

    setResult(null)

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setFileName("")
      setRows([])
      setParseErrors([])
      setFileError("That file is not a .xlsx workbook. Save the sheet as Excel (.xlsx) and try again.")
      return
    }

    if (file.size > 10_000_000) {
      setFileName("")
      setRows([])
      setParseErrors([])
      setFileError("That file is larger than 10 MB. Split it into smaller sheets.")
      return
    }

    setFileName(file.name)
    setIsParsing(true)
    setFileError(null)

    try {
      const { readSheet } = await import("read-excel-file/browser")
      const data = (await readSheet(file)) as unknown[][]
      const parsed = parseCollectibleSheet(data)

      setRows(parsed.rows)
      setParseErrors(parsed.errors)

      if (parsed.rows.length === 0) {
        setFileError(
          "No collectible rows were found. The sheet needs a header row (or a Name in the first column) and at least one row with a name.",
        )
      }
    } catch {
      setRows([])
      setParseErrors([])
      setFileError("The file could not be read. Make sure it is a valid .xlsx workbook.")
    } finally {
      setIsParsing(false)
    }
  }

  async function handleDownloadTemplate() {
    setIsDownloading(true)

    try {
      const writeXlsxFile = (await import("write-excel-file/browser")).default

      const workbook = writeXlsxFile(
        [[...COLLECTIBLE_IMPORT_COLUMNS], ...EXAMPLE_ROWS],
        {
          columns: [
            { width: 34 },
            { width: 18 },
            { width: 14 },
            { width: 10 },
            { width: 13 },
            { width: 15 },
            { width: 15 },
            { width: 10 },
            { width: 20 },
            { width: 18 },
            { width: 10 },
            { width: 44 },
            { width: 34 },
          ],
        },
      )

      await workbook.toFile("retrovault-collection-template.xlsx")
    } catch {
      toast.error("The template could not be generated.")
    } finally {
      setIsDownloading(false)
    }
  }

  async function handleImport() {
    setIsImporting(true)

    try {
      const now = new Date().toISOString()
      let inserted = 0
      const errors: Array<{ row: number; message: string }> = []

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]
        try {
          await insertCollectibleClient(userId, {
            name: row.name,
            category: row.category,
            image: null,
            description: row.notes,
            quantity: row.quantity,
            condition: row.condition,
            acquiredAt: row.acquiredAt,
            purchasePrice: row.purchasePrice,
            currentValue: row.currentValue,
            currency: row.currency,
            storageLocation: row.storageLocation,
            favorite: row.favorite,
            barcode: row.barcode || null,
            notes: row.description,
            now,
          })
          inserted++
        } catch {
          errors.push({ row: i + 2, message: "Failed to insert row." })
        }
      }

      setResult({
        ok: inserted > 0,
        inserted,
        updated: 0,
        skipped: rows.length - inserted,
        errors,
        error: inserted === 0 ? "No rows could be imported." : undefined,
      })

      if (inserted > 0) {
        toast.success(`${inserted} added`)
        onOpenChange(false)
      }
    } catch {
      setResult({
        ok: false,
        inserted: 0,
        updated: 0,
        skipped: rows.length,
        errors: [],
        error: "The import could not be completed. Please try again.",
      })
    } finally {
      setIsImporting(false)
    }
  }

  function handleOpenChange(next: boolean) {
    if (isImporting) {
      return
    }

    if (!next) {
      reset()
    }

    onOpenChange(next)
  }

  const errors = [...parseErrors, ...(result?.errors ?? [])]
  const hasFile = fileName !== ""
  const canImport =
    rows.length > 0 && !isParsing && !isImporting && !result?.ok
  const preview = rows.slice(0, MAX_PREVIEW_ROWS)

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Import from Excel</DialogTitle>
          <DialogDescription>
            Upload an .xlsx sheet of collectibles. Rows are matched by column
            header, so the order can be rearranged. A barcode that already
            exists updates that collectible (its photo is kept) — everything
            else is added.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setIsDragging(false)
              void handleFile(event.dataTransfer.files?.[0])
            }}
            className={[
              "import-dropzone",
              isDragging ? "is-dragging" : "",
            ].join(" ")}
          >
            {isParsing ? (
              <Loader2 className="size-6 animate-spin" />
            ) : (
              <FileSpreadsheet className="size-6" />
            )}
            <p className="text-sm font-medium">
              {hasFile ? fileName : "Drop an .xlsx file here, or click to browse"}
            </p>
            <p className="text-muted-foreground text-xs">
              Excel workbook · up to 1,000 rows · 10 MB max
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={(event) => {
                void handleFile(event.target.files?.[0])
                event.target.value = ""
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-muted-foreground text-xs">
              Columns: {COLLECTIBLE_IMPORT_COLUMNS.join(" · ")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <Loader2 data-icon="inline-start" className="animate-spin" />
              ) : (
                <Download data-icon="inline-start" />
              )}
              Template
            </Button>
          </div>

          {fileError ? (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>The sheet needs attention</AlertTitle>
              <AlertDescription>{fileError}</AlertDescription>
            </Alert>
          ) : null}

          {rows.length > 0 ? (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge variant="secondary">{rows.length} rows ready</Badge>
                {parseErrors.length > 0 ? (
                  <Badge variant="destructive">{parseErrors.length} skipped</Badge>
                ) : null}
              </div>

              <ScrollArea className="h-56 border-2 border-black/10">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/60 text-muted-foreground sticky top-0">
                    <tr>
                      <th className="px-2 py-1.5 font-medium">Name</th>
                      <th className="px-2 py-1.5 font-medium">Category</th>
                      <th className="px-2 py-1.5 font-medium">Condition</th>
                      <th className="px-2 py-1.5 text-right font-medium">Qty</th>
                      <th className="px-2 py-1.5 text-right font-medium">Value</th>
                      <th className="px-2 py-1.5 font-medium">Barcode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((row, index) => (
                      <tr key={`${row.name}-${index}`} className="border-t border-black/10">
                        <td className="max-w-[220px] truncate px-2 py-1.5">{row.name}</td>
                        <td className="max-w-[120px] truncate px-2 py-1.5">
                          {row.category || "—"}
                        </td>
                        <td className="px-2 py-1.5">{row.condition || "—"}</td>
                        <td className="px-2 py-1.5 text-right">{row.quantity}</td>
                        <td className="px-2 py-1.5 text-right">
                          {row.currentValue === null
                            ? "—"
                            : formatMoney(row.currentValue)}
                        </td>
                        <td className="max-w-[120px] truncate px-2 py-1.5">
                          {row.barcode || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollArea>

              {rows.length > MAX_PREVIEW_ROWS ? (
                <p className="text-muted-foreground text-xs">
                  Showing the first {MAX_PREVIEW_ROWS} of {rows.length} rows.
                </p>
              ) : null}

              {rows[0]?.acquiredAt ? null : (
                <p className="text-muted-foreground text-xs">
                  Tip: dates can be written as 1998-06-14, 06/14/1998, 14.06.1998,
                  or just the year (1998).
                </p>
              )}
            </div>
          ) : null}

          {errors.length > 0 ? (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>
                {errors.length} row{errors.length === 1 ? "" : "s"} will be skipped
              </AlertTitle>
              <AlertDescription>
                <ul className="max-h-28 overflow-y-auto text-xs">
                  {errors.slice(0, 20).map((error, index) => (
                    <li key={`${error.row}-${index}`}>
                      Row {error.row}: {error.message}
                    </li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          ) : null}

          {result && !result.ok && result.error ? (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Import failed</AlertTitle>
              <AlertDescription>{result.error}</AlertDescription>
            </Alert>
          ) : null}

          {result?.ok ? (
            <Alert>
              <CheckCircle2 />
              <AlertTitle>Imported</AlertTitle>
              <AlertDescription>
                {result.inserted} added · {result.updated} updated
                {result.skipped > 0 ? ` · ${result.skipped} skipped` : ""}
              </AlertDescription>
            </Alert>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isImporting}
          >
            {result?.ok ? "Done" : "Cancel"}
          </Button>
          <Button type="button" onClick={handleImport} disabled={!canImport}>
            {isImporting ? (
              <Loader2 data-icon="inline-start" className="animate-spin" />
            ) : (
              <Upload data-icon="inline-start" />
            )}
            {isImporting ? "Importing" : `Import ${rows.length || ""}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
