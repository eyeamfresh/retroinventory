"use client"

import * as React from "react"
import {
  CameraOff,
  CheckCircle2,
  Link2,
  ScanLine,
  Search,
} from "lucide-react"
import { toast } from "sonner"

import {
  setCollectibleBarcodeClient,
  updateCollectibleQuantityClient,
} from "@/lib/collectibles-client"
import {
  capturePhotoNative,
  decodeBarcode,
  isNativeApp,
} from "@/lib/scan-camera"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import type { Collectible } from "@/lib/types"

type Match = { collectible: Collectible } | { assignCode: string }

function findMatch(collectibles: Collectible[], code: string): Collectible | null {
  const trimmed = code.trim()

  if (!trimmed) {
    return null
  }

  const lower = trimmed.toLowerCase()

  return (
    collectibles.find(
      (collectible) =>
        collectible.barcode !== null && collectible.barcode.toLowerCase() === lower,
    ) ?? null
  )
}

function describeCameraError(error: unknown): string {
  const message =
    error instanceof Error ? `${error.name}: ${error.message}` : String(error)

  if (message.includes("NotAllowedError")) {
    return "Camera access was denied. Allow the camera in your browser settings, or type the code below."
  }

  if (
    message.includes("NotFoundError") ||
    message.includes("OverconstrainedError")
  ) {
    return "No camera was found on this device. Type the code below instead."
  }

  if (message.includes("NotReadableError")) {
    return "The camera is already in use by another app. Close it and try again, or type the code below."
  }

  return "The camera could not be started. Type the code below instead."
}

function ScannerContent({
  collectibles,
  userId,
}: {
  collectibles: Collectible[]
  userId: string
}) {
  const [scannedCode, setScannedCode] = React.useState<string | null>(null)
  const [cameraError, setCameraError] = React.useState<string | null>(null)
  const [cameraReady, setCameraReady] = React.useState(false)
  const [manualCode, setManualCode] = React.useState("")
  const [assignQuery, setAssignQuery] = React.useState("")
  const [adjustInput, setAdjustInput] = React.useState("")
  const [isSaving, startSaving] = React.useTransition()
  const [isAssigning, startAssigning] = React.useTransition()
  const [isCapturing, setIsCapturing] = React.useState(false)
  const [isDecoding, setIsDecoding] = React.useState(false)
  const nativeRef = React.useRef<boolean>(false)
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const lastScanRef = React.useRef<{ code: string; at: number } | null>(null)

  // Native (APK) path: capture a still photo through the Capacitor Camera
  // plugin, then decode it with ZXing. Used instead of the live video stream
  // because getUserMedia is unreliable inside the Android WebView.
  async function captureAndDecode() {
    try {
      setIsCapturing(true)
      setCameraError(null)

      const photo = await capturePhotoNative()

      setIsCapturing(false)

      // Silent on cancel — backing out of the camera is not an error.
      if (!photo) {
        return
      }

      setIsDecoding(true)
      const code = await decodeBarcode(photo.dataUrl)
      setIsDecoding(false)

      if (!code) {
        setCameraError(
          "No barcode found in the photo. Try again with better lighting, or type the code below.",
        )
        return
      }

      const now = Date.now()
      const last = lastScanRef.current

      if (last && last.code === code && now - last.at < 2500) {
        return
      }

      lastScanRef.current = { code, at: now }
      setScannedCode(code)
      setAssignQuery("")
      setAdjustInput("")
    } catch (error) {
      setIsCapturing(false)
      setIsDecoding(false)
      const message =
        error instanceof Error ? `${error.name}: ${error.message}` : String(error)

      if (message.toLowerCase().includes("cancel")) {
        return
      }

      setCameraError(`Camera problem: ${message}`)
    }
  }

  // Start the live video camera on mount (web path); the stream stops when
  // the dialog closes and this component unmounts.
  React.useEffect(() => {
    // In the native app the live stream is skipped entirely — the Take Photo
    // button drives capture instead.
    if (isNativeApp()) {
      nativeRef.current = true
      setCameraReady(true)
      return
    }
    let cancelled = false
    let stopStreams: (() => void) | null = null

    async function start() {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser")
        const reader = new BrowserMultiFormatReader()

        if (cancelled || !videoRef.current) {
          return
        }

        const controls = await reader.decodeFromVideoDevice(
          undefined,
          videoRef.current,
          (result) => {
            if (!result) {
              return
            }

            const text = result.getText().trim()

            if (!text) {
              return
            }

            const now = Date.now()
            const last = lastScanRef.current

            if (last && last.code === text && now - last.at < 2500) {
              return
            }

            lastScanRef.current = { code: text, at: now }

            setScannedCode(text)
            setAssignQuery("")
            setAdjustInput("")
          },
        )

        if (cancelled) {
          controls.stop()
          return
        }

        stopStreams = () => controls.stop()
        setCameraReady(true)
        setCameraError(null)
      } catch (error) {
        if (!cancelled) {
          setCameraReady(false)
          setCameraError(describeCameraError(error))
        }
      }
    }

    void start()

    return () => {
      cancelled = true
      stopStreams?.()
    }
  }, [])

  const match: Match | null = React.useMemo(() => {
    if (!scannedCode) {
      return null
    }

    const collectible = findMatch(collectibles, scannedCode)

    return collectible ? { collectible } : { assignCode: scannedCode }
  }, [scannedCode, collectibles])

  const assignCandidates = React.useMemo(() => {
    if (!match || !("assignCode" in match)) {
      return []
    }

    const search = assignQuery.trim().toLowerCase()

    if (!search) {
      return []
    }

    return collectibles
      .filter((collectible) =>
        [collectible.name, collectible.category, collectible.barcode]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search),
      )
      .slice(0, 6)
  }, [match, assignQuery, collectibles])

  function applyCode(code: string) {
    setScannedCode(code)
    setAdjustInput("")
    setAssignQuery("")
  }

  function adjust(collectible: Collectible, delta: number) {
    const next = Math.max(0, collectible.quantity + delta)

    startSaving(async () => {
      const ok = await updateCollectibleQuantityClient(
        userId,
        collectible.id,
        next,
        new Date().toISOString(),
      )

      if (ok) {
        toast.success(`${collectible.name}: ${next}`)
        setScannedCode(null)
        setAdjustInput("")
      }
    })
  }

  function saveExact(collectible: Collectible) {
    const trimmed = adjustInput.trim()
    const parsed = Number(trimmed)

    if (!trimmed || !Number.isFinite(parsed) || parsed < 0) {
      toast.error("Enter a valid number.")
      return
    }

    const next = Math.round(parsed)

    startSaving(async () => {
      const ok = await updateCollectibleQuantityClient(
        userId,
        collectible.id,
        next,
        new Date().toISOString(),
      )

      if (ok) {
        toast.success(`${collectible.name}: ${next}`)
        setScannedCode(null)
        setAdjustInput("")
      }
    })
  }

  function assignTo(collectible: Collectible) {
    if (!match || !("assignCode" in match)) {
      return
    }

    startAssigning(async () => {
      await setCollectibleBarcodeClient(
        userId,
        collectible.id,
        match.assignCode,
        new Date().toISOString(),
      )

      toast.success(`Barcode linked to ${collectible.name}`)
      setScannedCode(null)
      setAssignQuery("")
    })
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Scan barcode</DialogTitle>
        <DialogDescription>
          Point the camera at a barcode. Scanning works on phones, tablets, and
          webcams. You can also type a code by hand.
        </DialogDescription>
      </DialogHeader>

      {nativeRef.current ? (
        <div className="flex flex-col items-center justify-center gap-4 border bg-black/5 py-10">
          <Button
            type="button"
            size="lg"
            onClick={captureAndDecode}
            disabled={isCapturing || isDecoding}
          >
            {isCapturing ? (
              <>Opening camera…</>
            ) : isDecoding ? (
              <>Scanning photo…</>
            ) : (
              <>Take Photo</>
            )}
          </Button>
          <p className="text-muted-foreground text-xs">
            Hold the barcode steady in the photo, then tap Take Photo.
          </p>
        </div>
      ) : (
        <div className="relative aspect-video w-full overflow-hidden border bg-black">
          <video ref={videoRef} muted playsInline className="size-full object-cover" />
          <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-red-500/70" />
          {cameraError ? (
            <div className="text-muted-foreground absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/80 p-6 text-center">
              <CameraOff className="text-muted-foreground size-8" />
              <p className="text-sm">{cameraError}</p>
            </div>
          ) : null}
          {!cameraError && !cameraReady ? (
            <div className="text-muted-foreground absolute inset-0 flex items-center justify-center bg-black/60">
              <p className="text-sm">Starting camera…</p>
            </div>
          ) : null}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Input
          value={manualCode}
          onChange={(event) => setManualCode(event.target.value)}
          placeholder="Type a barcode to scan"
          aria-label="Manual barcode entry"
          onKeyDown={(event) => {
            if (event.key === "Enter" && manualCode.trim()) {
              applyCode(manualCode.trim())
            }
          }}
        />
        <Button
          variant="outline"
          disabled={!manualCode.trim()}
          onClick={() => applyCode(manualCode.trim())}
        >
          <ScanLine data-icon="inline-start" />
          Look up
        </Button>
      </div>

      {match && "collectible" in match ? (
        <div className="border-primary/30 bg-primary/5 flex flex-col gap-3 border p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-sm font-medium">
                {match.collectible.name}
              </span>
              <span className="text-muted-foreground font-mono text-xs">
                {match.collectible.category ? `${match.collectible.category} · ` : ""}
                {match.collectible.barcode ?? "no barcode"}
              </span>
            </div>
            <Badge variant="secondary" className="tabular-nums">
              qty {match.collectible.quantity}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={() => adjust(match.collectible, -10)}
            >
              −10
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={() => adjust(match.collectible, -1)}
            >
              −1
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={() => adjust(match.collectible, 1)}
            >
              +1
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={() => adjust(match.collectible, 10)}
            >
              +10
            </Button>
            <div className="ml-auto flex items-center gap-1.5">
              <Input
                value={adjustInput}
                onChange={(event) => setAdjustInput(event.target.value)}
                placeholder="Set exact"
                aria-label="Set exact quantity"
                inputMode="numeric"
                className="w-24"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    saveExact(match.collectible)
                  }
                }}
              />
              <Button
                size="sm"
                disabled={isSaving}
                onClick={() => saveExact(match.collectible)}
              >
                <CheckCircle2 data-icon="inline-start" />
                Save
              </Button>
            </div>
          </div>
        </div>
      ) : match && "assignCode" in match ? (
        <div className="border-border flex flex-col gap-3 border p-4">
          <div className="flex items-center gap-2">
            <ScanLine className="text-muted-foreground size-4" />
            <p className="text-sm">
              No item matches{" "}
              <span className="text-destructive font-mono text-xs">
                {match.assignCode}
              </span>
              . Link it to a collectible:
            </p>
          </div>
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              value={assignQuery}
              onChange={(event) => setAssignQuery(event.target.value)}
              placeholder="Search by name or category"
              aria-label="Find collectible to link barcode"
              className="pl-8"
            />
          </div>
          {assignCandidates.length > 0 ? (
            <ul className="divide-y overflow-hidden border">
              {assignCandidates.map((collectible) => (
                <li key={collectible.id}>
                  <button
                    type="button"
                    disabled={isAssigning}
                    onClick={() => assignTo(collectible)}
                    className="hover:bg-muted flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium">{collectible.name}</span>
                      <span className="text-muted-foreground text-xs">
                        {collectible.category || "Uncategorized"}
                      </span>
                    </span>
                    <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1 text-xs">
                      <Link2 className="size-3.5" />
                      Link
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : assignQuery ? (
            <p className="text-muted-foreground text-sm">
              No collectibles match that search.
            </p>
          ) : (
            <p className="text-muted-foreground text-sm">
              Search above, then tap a collectible to save this barcode on it.
            </p>
          )}
        </div>
      ) : null}
    </DialogContent>
  )
}

export function ScannerDialog({
  open,
  onOpenChange,
  collectibles,
  userId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  collectibles: Collectible[]
  userId: string
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? <ScannerContent collectibles={collectibles} userId={userId} /> : null}
    </Dialog>
  )
}
