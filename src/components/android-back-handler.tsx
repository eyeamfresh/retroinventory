"use client"

import * as React from "react"

/**
 * Handle the Android hardware/gesture back button inside the Capacitor shell.
 *
 * Without this, Android finishes the activity on every back press: the user
 * cannot leave an item detail view, nor close an open dialog, without exiting
 * the app. The handler keeps the expected mobile behaviour:
 *
 * 1. An open dialog/alert-dialog/drawer is dismissed first (Escape is what
 *    Base UI listens for, so it closes the topmost popup).
 * 2. Otherwise, walk back through the WebView history (gallery -> item).
 * 3. On the first screen, exit the app.
 */
const OVERLAY_SELECTOR = [
  '[data-slot="dialog-content"]',
  '[data-slot="alert-dialog-content"]',
  '[data-slot="drawer-content"]',
].join(",")

/**
 * Base UI keeps closed popups mounted (with `hidden`/`data-closed`), so a plain
 * `querySelector` can match an invisible overlay. That would swallow every back
 * press after a dialog had been opened once, trapping the user on the page.
 */
function findOpenOverlay(): HTMLElement | null {
  const overlays = document.querySelectorAll<HTMLElement>(OVERLAY_SELECTOR)

  for (let index = overlays.length - 1; index >= 0; index -= 1) {
    const overlay = overlays[index]

    if (overlay.hasAttribute("hidden") || overlay.hasAttribute("data-closed")) {
      continue
    }

    if (overlay.getClientRects().length === 0) {
      continue
    }

    return overlay
  }

  return null
}

export function AndroidBackHandler() {
  React.useEffect(() => {
    let disposed = false
    let removeListener: (() => void) | undefined

    async function attach() {
      const { Capacitor } = await import("@capacitor/core")
      if (!Capacitor.isNativePlatform()) return

      const { App } = await import("@capacitor/app")
      if (disposed) return

      const handle = await App.addListener("backButton", ({ canGoBack }) => {
        const overlay = findOpenOverlay()

        if (overlay) {
          document.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
          )
          return
        }

        if (canGoBack || window.history.length > 1) {
          window.history.back()
          return
        }

        App.exitApp()
      })

      removeListener = () => {
        handle.remove()
      }
    }

    attach().catch(() => {
      // Web build or plugin unavailable: keep the browser's normal behaviour.
    })

    return () => {
      disposed = true
      removeListener?.()
    }
  }, [])

  return null
}
