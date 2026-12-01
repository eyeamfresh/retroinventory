"use client"

import * as React from "react"
import { Loader2, Search, X } from "lucide-react"

import { searchDiecastCarsClient, type DiecastSearchResult } from "@/lib/diecast-client"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"

/** Client-side bitmap read: fetches an image URL and returns a resized data-URL. */
async function imageUrlToDataUrl(imageUrl: string): Promise<string | null> {
  try {
    const res = await fetch(imageUrl)

    if (!res.ok || !res.body) {
      return null
    }

    const blob = await res.blob()

    if (!blob.type.startsWith("image/")) {
      return null
    }

    const bitmap = await createImageBitmap(blob)
    const canvas = document.createElement("canvas")
    const maxSide = 240
    const scale = Math.min(maxSide / bitmap.width, maxSide / bitmap.height, 1)

    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))

    const ctx = canvas.getContext("2d")

    if (!ctx) {
      return null
    }

    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    return canvas.toDataURL("image/webp", 0.75)
  } catch {
    return null
  }
}

type DiecastSearchDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called when the user picks a result. Provides the result plus a
   *  client-resized image data-URL so the parent can pre-fill the collectible
   *  form. */
  onSelect: (result: DiecastSearchResult, imageDataUrl: string | null) => void
}

export function DiecastSearchDialog({
  open,
  onOpenChange,
  onSelect,
}: DiecastSearchDialogProps) {
  const [query, setQuery] = React.useState("")
  const [selected, setSelected] = React.useState<DiecastSearchResult | null>(null)
  const [imageDataUrl, setImageDataUrl] = React.useState<string | null>(null)
  const [adding, setAdding] = React.useState(false)
  const [searching, setSearching] = React.useState(false)
  const [results, setResults] = React.useState<DiecastSearchResult[]>([])
  const [searchError, setSearchError] = React.useState<string | null>(null)

  // Remount the form when the dialog opens so it starts fresh.
  /* eslint-disable react-hooks/set-state-in-effect -- Reset transient search state when a new dialog session starts. */
  React.useEffect(() => {
    if (open) {
      setQuery("")
      setSelected(null)
      setImageDataUrl(null)
      setAdding(false)
      setResults([])
      setSearchError(null)
    }
  }, [open])
  /* eslint-enable react-hooks/set-state-in-effect */

  async function handleSearch(event: React.FormEvent) {
    event.preventDefault()
    if (!query || query.length < 2) {
      setSearchError("Type at least two characters.")
      return
    }

    setSearching(true)
    setSearchError(null)
    setResults([])

    try {
      const found = await searchDiecastCarsClient(query)
      setResults(found)
    } catch (error) {
      setSearchError(
        error instanceof Error ? error.message : "The diecast search could not complete.",
      )
    } finally {
      setSearching(false)
    }
  }

  async function handleSelect(result: DiecastSearchResult) {
    setSelected(result)

    if (result.imageUrl) {
      const dataUrl = await imageUrlToDataUrl(result.imageUrl)
      setImageDataUrl(dataUrl ?? null)
    } else {
      setImageDataUrl(null)
    }
  }

  async function handleAdd() {
    if (!selected) {
      return
    }

    setAdding(true)

    try {
      // Let the image data-URL settle before closing.
      await new Promise((resolve) => setTimeout(resolve, 50))
    } finally {
      setAdding(false)
    }

    onOpenChange(false)
    onSelect(selected, imageDataUrl ?? null)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[calc(100vh-10px)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Search diecast cars</DialogTitle>
          <DialogDescription>
            Enter part of a Hot Wheels, Matchbox, or CardTuned car name (model,
            year, or series) to find info and images.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSearch} className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="diecast-query">Search</FieldLabel>
            <Input
              id="diecast-query"
              name="query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder='e.g. "69 Mustang" or "HW City"'
              required
            />
          </Field>

          <Button type="submit" disabled={searching || query.length < 2}>
            {searching ? (
              <Loader2 className="animate-spin" data-icon="inline-start" />
            ) : null}
            {searching ? "Searching" : "Search"}
          </Button>

          {searchError ? (
            <p
              role="alert"
              className="border-destructive/30 bg-destructive/10 text-destructive rounded border px-3 py-2 text-sm"
            >
              {searchError}
            </p>
          ) : null}

          {results.length > 0 && (
            <>
              <Separator />
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-muted-foreground">
                  {results.length} result{results.length !== 1 ? "s" : ""}
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {results.map((result) => {
                    const isSelected = selected?.id === result.id

                    return (
                      <button
                        key={result.id}
                        type="button"
                        onClick={() => handleSelect(result)}
                        aria-pressed={isSelected}
                        className={`flex flex-col gap-2 border rounded-md p-2 bg-card transition-all ${
                          isSelected
                            ? "border-primary bg-primary/10 shadow-md ring-1 ring-primary"
                            : "border-black/10 hover:border-accent hover:shadow-sm"
                        }`}
                      >
                        <div
                          className="bg-muted flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-md"
                        >
                          {result.imageUrl ? (
                            <img
                              src={result.imageUrl}
                              alt=""
                              className="size-full object-cover"
                              loading="lazy"
                              onError={(event) => {
                                event.currentTarget.className = "hidden"
                              }}
                            />
                          ) : (
                            <Search className="size-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          <h3 className="font-semibold truncate text-sm">
                            {result.name}
                          </h3>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {result.manufacturer}
                            {result.year ? ` · ${result.year}` : null}
                            {result.series ? ` · ${result.series}` : null}
                          </p>
                        </div>
                        {isSelected ? (
                          <div className="bg-primary text-primary-foreground flex size-5 shrink-0 items-center justify-center rounded-full">
                            <X size="3" />
                          </div>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </form>

        <DialogFooter className="flex justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={searching || adding}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!selected || searching || adding}
            onClick={handleAdd}
          >
            {adding ? (
              <Loader2 className="animate-spin" data-icon="inline-start" />
            ) : null}
            {selected ? "Add to collection" : "Select a car"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
