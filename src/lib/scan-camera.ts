"use client"

/**
 * Native camera capture for the Android APK (Capacitor).
 *
 * The WebView's getUserMedia camera stream is unreliable on many Android
 * devices (and requires runtime permissions that a plain WebView cannot
 * prompt for), so the scanner falls back to the native Capacitor Camera:
 * the user takes a photo, the image is downscaled on a canvas, and ZXing
 * decodes the barcode from the still frame.
 *
 * All imports are dynamic so the web build never loads @capacitor/camera.
 */

export type CapturedImage = { dataUrl: string }

/** True when running inside a Capacitor native shell. */
export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
    .Capacitor
  return Boolean(cap?.isNativePlatform?.())
}

/**
 * Capture a photo via the native Capacitor Camera plugin.
 * Returns null when the user cancels.
 */
export async function capturePhotoNative(): Promise<CapturedImage | null> {
  const cap = (window as unknown as {
    Capacitor?: {
      registerPlugin?: (name: string) => unknown
    }
  }).Capacitor

  if (!cap?.registerPlugin) {
    throw new Error("Capacitor is unavailable")
  }

  const Camera = cap.registerPlugin("Camera") as {
    getPhoto: (options: Record<string, unknown>) => Promise<{
      dataUrl?: string
      webPath?: string
    }>
  }

  // NOTE: do NOT pass width/height with source CAMERA — on Samsung devices
  // the plugin's resize pipeline fails and misreports "User cancelled".
  const photo = await Camera.getPhoto({
    resultType: "uri",
    source: "camera",
    quality: 80,
    allowEditing: false,
  })

  if (!photo) {
    return null
  }

  if (photo.dataUrl) {
    return { dataUrl: photo.dataUrl }
  }

  if (photo.webPath) {
    // Fetch the web-accessible copy and convert to a data URL so the canvas
    // is never tainted by cross-origin rules.
    const res = await fetch(photo.webPath)
    const blob = await res.blob()

    return await new Promise<CapturedImage | null>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve({ dataUrl: String(reader.result) })
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  }

  return null
}

/** Decode a barcode from a captured image using ZXing (canvas-downscaled). */
export async function decodeBarcode(dataUrl: string): Promise<string | null> {
  const { BrowserMultiFormatReader } = await import("@zxing/browser")
  const reader = new BrowserMultiFormatReader()

  try {
    const canvas = (await new Promise<HTMLCanvasElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => {
        const maxDim = 1600
        const scale = Math.min(
          1,
          maxDim / Math.max(image.naturalWidth, image.naturalHeight),
        )

        const target = document.createElement("canvas")
        target.width = Math.max(1, Math.round(image.naturalWidth * scale))
        target.height = Math.max(1, Math.round(image.naturalHeight * scale))

        const ctx = target.getContext("2d")

        if (!ctx) {
          reject(new Error("Canvas 2D context unavailable"))
          return
        }

        ctx.drawImage(image, 0, 0, target.width, target.height)
        resolve(target)
      }
      image.onerror = () => reject(new Error("Image failed to load"))
      image.src = dataUrl
    }))

    const result = await reader.decodeFromCanvas(canvas)
    return result ? result.getText().trim() : null
  } catch (error) {
    console.error("Barcode decode error:", error)
    return null
  }
}
