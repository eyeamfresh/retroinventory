"use client"

import * as React from "react"
import { Camera, ImagePlus, Loader2, X } from "lucide-react"

import {
  insertCollectibleClient,
  updateCollectibleClient,
} from "@/lib/collectibles-client"
import type { Collectible } from "@/lib/types"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

/** Preset grades; an imported sheet may carry any other grade as free text. */
const CONDITION_OPTIONS = ["Mint", "Near Mint", "Excellent", "Good", "Fair", "Poor"]
const CATEGORY_OPTIONS = ["Comics", "Coins", "Cards", "Funko", "Trading Cards"]

/** Client-side bitmap read: resizes to ~240px keeping aspect, returns a data-URL. */
async function readImageFile(file: File): Promise<string | null> {
  if (file.size > 25_000_000) {
    return null
  }

  const bitmap = await createImageBitmap(file)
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
}

/** Fetch an image from a web URL and resize it to ~240px as a data-URL. */
async function readImageUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url)

    if (!res.ok || !res.body) {
      return null
    }

    const blob = await res.blob()

    if (!blob.type.startsWith("image/")) {
      return null
    }

    if (blob.size > 25_000_000) {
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

export function CollectibleFormDialog({
  open,
  onOpenChange,
  collectible,
  prefilled,
  userId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  collectible?: Collectible | null
  /** Pre-filled values used when adding a new collectible (e.g. from a
   *  diecast search). The form stays in "add" mode (createCollectible). */
  prefilled?: Collectible | null
  /** User id for client-side storage (offline/APK mode). */
  userId?: string
}) {
  const liveIsEdit =
    collectible !== undefined && collectible !== null && !prefilled
  const liveSource = prefilled ?? collectible

  // Keep the mode and values stable while the dialog animates closed. The
  // parent clears its edit target as soon as `onOpenChange(false)` fires, so
  // reading the live props mid-close would swap "Edit collectible" for
  // "Add collectible". That remounts the popup during its exit animation and
  // can leave an uncloseable add form on screen (notably in the Android app).
  const [session, setSession] = React.useState(() => ({
    isEdit: liveIsEdit,
    source: liveSource,
  }))
  const isEdit = open ? liveIsEdit : session.isEdit
  const source = open ? liveSource : session.source
  const [image, setImage] = React.useState<string | null>(source?.image ?? null)
  const [fileError, setFileError] = React.useState<string | null>(null)
  const [webUrl, setWebUrl] = React.useState("")
  const [webError, setWebError] = React.useState<string | null>(null)
  const [isDownloading, setIsDownloading] = React.useState(false)
  const [renderKey, setRenderKey] = React.useState(0)
  const [isSaving, setIsSaving] = React.useState(false)
  const [saveError, setSaveError] = React.useState<string | null>(null)
  const imageInputRef = React.useRef<HTMLInputElement>(null)
  const webUrlRef = React.useRef<HTMLInputElement>(null)

  /* eslint-disable react-hooks/set-state-in-effect -- Reset transient dialog state at the start/end of a dialog session. */
  React.useEffect(() => {
    if (open) {
      setSession({ isEdit: liveIsEdit, source: liveSource })
      setImage(liveSource?.image ?? null)
      setFileError(null)
      setWebUrl("")
      setWebError(null)
      setSaveError(null)
      setRenderKey((k) => k + 1)
    }
  }, [open, liveIsEdit, liveSource, userId])
  /* eslint-enable react-hooks/set-state-in-effect */

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) {
      return
    }

    try {
      const dataUrl = await readImageFile(file)

      if (dataUrl) {
        setImage(dataUrl)
      } else {
        throw new Error("too-large")
      }
    } catch {
      setFileError("Pick a photo smaller than 10 MB.")
    }
  }

  async function handleDownloadFromUrl() {
    const url = webUrl.trim()
    if (!url) {
      setWebError("Paste an image link to download it.")
      return
    }

    setIsDownloading(true)
    setWebError(null)

    try {
      const dataUrl = await readImageUrl(url)

      if (dataUrl) {
        setImage(dataUrl)
        setWebUrl("")
        webUrlRef.current?.blur()
      } else {
        throw new Error("invalid")
      }
    } catch {
      setWebError("Could not download that image. Check the link and try again.")
    } finally {
      setIsDownloading(false)
    }
  }

  async function handleSave(formData: FormData) {
    if (!userId) {
      setSaveError("No user available.")
      return
    }

    setIsSaving(true)
    setSaveError(null)

    try {
      const barcode = String(formData.get("barcode") ?? "").trim().slice(0, 100)
      const now = new Date().toISOString()

      const payload = {
        name: String(formData.get("name") ?? ""),
        category: String(formData.get("category") ?? ""),
        description: String(formData.get("description") ?? ""),
        image: image ?? null,
        quantity: Number(formData.get("quantity") ?? 1),
        condition: String(formData.get("condition") ?? "Mint"),
        acquiredAt: String(formData.get("acquiredAt") ?? "").slice(0, 10) || null,
        purchasePrice: toMoney(formData.get("purchasePrice")),
        currentValue: toMoney(formData.get("currentValue")),
        currency: String(formData.get("currency") ?? "USD"),
        storageLocation: String(formData.get("storageLocation") ?? ""),
        favorite: formData.has("favorite"),
        barcode: barcode || null,
        notes: String(formData.get("notes") ?? ""),
        now,
      }

      if (isEdit && source) {
        const changes = await updateCollectibleClient(
          userId,
          source.id,
          { ...payload, now },
        )

        if (changes === 0) {
          setSaveError("This collectible was not found.")
          setIsSaving(false)
          return
        }
      } else {
        await insertCollectibleClient(userId, payload)
      }

      setIsSaving(false)
      onOpenChange(false)
    } catch (error) {
      setIsSaving(false)
      setSaveError(
        error instanceof Error ? error.message : "The collectible could not be saved.",
      )
    }
  }

  function toMoney(value: FormDataEntryValue | null): number | null {
    const trimmed = String(value ?? "").trim().replace(",", ".")
    if (!trimmed) return null
    const num = Number(trimmed)
    return Number.isFinite(num) && num >= 0 ? num : null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        key={`${isEdit ? "edit" : "new"}:${renderKey}`}
        className="sm:max-w-3xl max-h-[calc(100vh-10px)] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit collectible" : "Add collectible"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the details of this item in your collection."
              : "Catalog a physical collectible. Photos are optional."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            const formData = new FormData(event.currentTarget)
            handleSave(formData)
          }}
          className="flex flex-col gap-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="collectible-name">Name</FieldLabel>
              <Input
                id="collectible-name"
                name="name"
                defaultValue={source?.name ?? ""}
                placeholder="Field Guides 1978, signed copy?"
                required
              />
              <FieldDescription>
                Exact market name helps you find it.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="collectible-category">Category</FieldLabel>
              <Input
                id="collectible-category"
                name="category"
                list="collectible-category-options"
                defaultValue={source?.category ?? ""}
                placeholder="Comics, Coins, Cards, Funko, Trading Cards…"
              />
              <datalist id="collectible-category-options">
                {CATEGORY_OPTIONS.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
              <FieldDescription>
                Choose a suggestion or enter your own category.
              </FieldDescription>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_96px]">
            <Field>
              <FieldLabel htmlFor="collectible-condition">Condition</FieldLabel>
              <Select
                name="condition"
                defaultValue={source?.condition || "Mint"}
                items={(source?.condition && !CONDITION_OPTIONS.includes(source?.condition ?? "")
                  ? [source?.condition, ...CONDITION_OPTIONS]
                  : CONDITION_OPTIONS
                ).map((c) => ({
                  value: c,
                  label: c,
                }))}
              >
                <SelectTrigger aria-label="Condition" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(source?.condition && !CONDITION_OPTIONS.includes(source?.condition)
                    ? [source?.condition, ...CONDITION_OPTIONS]
                    : CONDITION_OPTIONS
                  ).map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="collectible-quantity">Quantity</FieldLabel>
              <Input
                id="collectible-quantity"
                name="quantity"
                type="number"
                min={0}
                step={1}
                defaultValue={String(source?.quantity ?? 1)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="collectible-acquired">Acquired</FieldLabel>
              <Input
                id="collectible-acquired"
                name="acquiredAt"
                type="date"
                defaultValue={source?.acquiredAt?.slice(0, 10) ?? ""}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="collectible-purchase">Purchase price</FieldLabel>
              <Input
                id="collectible-purchase"
                name="purchasePrice"
                type="number"
                step="0.01"
                min={0}
                placeholder="120.00"
                defaultValue={source?.purchasePrice ?? ""}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="collectible-value">Current value</FieldLabel>
              <Input
                id="collectible-value"
                name="currentValue"
                type="number"
                step="0.01"
                min={0}
                placeholder="145.50"
                defaultValue={source?.currentValue ?? ""}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="collectible-currency">Currency</FieldLabel>
              <Input
                id="collectible-currency"
                name="currency"
                maxLength={10}
                placeholder="USD"
                defaultValue={source?.currency || "USD"}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="collectible-storage">Storage location</FieldLabel>
              <Input
                id="collectible-storage"
                name="storageLocation"
                maxLength={120}
                placeholder="Close to the door…"
                defaultValue={source?.storageLocation ?? ""}
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="collectible-barcode">Barcode</FieldLabel>
            <Input
              id="collectible-barcode"
              name="barcode"
              inputMode="numeric"
              maxLength={100}
              placeholder="Scan it later"
              defaultValue={source?.barcode ?? ""}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="collectible-description">Description</FieldLabel>
            <Textarea
              id="collectible-description"
              name="description"
              maxLength={2000}
              rows={3}
              placeholder="Any story: how it got here, what makes it special…"
              defaultValue={source?.description ?? ""}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="collectible-notes">Notes</FieldLabel>
            <Textarea
              id="collectible-notes"
              name="notes"
              maxLength={4000}
              rows={2}
              placeholder="Seller, invoice, where you keep it…"
              defaultValue={source?.notes ?? ""}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="collectible-photo-url">Photo from web link</FieldLabel>
            <div className="flex items-center gap-2">
              <Input
                id="collectible-photo-url"
                ref={webUrlRef}
                value={webUrl}
                onChange={(event) => setWebUrl(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    handleDownloadFromUrl()
                  }
                }}
                placeholder="https://example.com/image.jpg"
                disabled={isDownloading}
              />
              <Button
                type="button"
                onClick={handleDownloadFromUrl}
                disabled={isDownloading || !webUrl.trim()}
              >
                {isDownloading ? (
                  <Loader2 className="animate-spin" data-icon="inline-start" />
                ) : null}
                Download
              </Button>
            </div>
            <FieldDescription className="text-[11px]">
              Paste an image link to download and attach it. Auto-cropped to 240px.
            </FieldDescription>
            {webError ? (
              <p role="alert" className="text-destructive text-xs">{webError}</p>
            ) : null}
          </Field>

          <FieldGroup>
            <div className="grid gap-2.5 sm:grid-cols-[180px_auto] sm:items-center">
              <div className="bg-muted flex items-center gap-2 border px-2 py-1.5">
                <Label className="text-muted-foreground text-xs">Photo</Label>
                <Input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  aria-label="Choose photo"
                  onChange={handleFile}
                />
                <div className="bg-card size-24 overflow-hidden border shadow-sm">
                  {image ? (
                    <img
                      src={image}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="text-muted-foreground flex size-full items-center justify-center">
                      <ImagePlus className="size-6" />
                    </div>
                  )}
                </div>
                {image ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => setImage(null)}
                    aria-label="Remove photo"
                  >
                    <X />
                  </Button>
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => imageInputRef.current?.click()}
                >
                  <Camera data-icon="inline-start" />
                  {image ? "Change photo" : "Choose photo"}
                </Button>
                <FieldDescription className="text-[11px]">
                  Auto-cropped to 240px. Optional.
                </FieldDescription>
              </div>
            </div>
            {fileError ? (
              <p role="alert" className="text-destructive text-xs">{fileError}</p>
            ) : null}
          </FieldGroup>

          {saveError ? (
            <p role="alert" className="text-destructive text-xs">{saveError}</p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="animate-spin" data-icon="inline-start" />
              ) : null}
              {isSaving ? (isEdit ? "Saving" : "Adding") : isEdit ? "Save" : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
