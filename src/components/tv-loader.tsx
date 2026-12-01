"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

/** Matches the progress-bar animation duration exactly. */
const SPLASH_MS = 3200

const SPLASH_CSS = `
.rs-splash {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  box-sizing: border-box;
  margin: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  background: radial-gradient(circle at 50% 42%, #154555 0%, #0D2C37 55%, #0A242E 100%);
  color: #7DD3FC;
  font-family: system-ui, -apple-system, sans-serif;
  padding: 48px 28px;
  overflow: hidden;
}
@keyframes rs-pulseGlow {
  0%, 100% { transform: scale(0.98); filter: drop-shadow(0 0 12px rgba(0,240,255,0.3)); }
  50% { transform: scale(1.03); filter: drop-shadow(0 0 24px rgba(0,240,255,0.65)); }
}
@keyframes rs-loadFill { to { width: 100%; } }
.rs-splash-emblem-wrap {
  margin-top: auto;
  margin-bottom: auto;
  text-align: center;
  animation: rs-pulseGlow 2.8s ease-in-out infinite;
}
.rs-splash-emblem {
  width: 220px;
  height: 220px;
  object-fit: contain;
  border-radius: 28px;
  box-shadow: 0 0 40px rgba(0, 240, 255, 0.25), 0 8px 30px rgba(0, 0, 0, 0.45);
}
.rs-splash-title {
  margin: 14px 0 0;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.22em;
  color: #BAE6FD;
}
.rs-splash-loader { width: 100%; max-width: 320px; }
.rs-splash-track {
  width: 100%;
  height: 5px;
  background: #071A22;
  border-radius: 99px;
  overflow: hidden;
}
.rs-splash-bar {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, #38BDF8, #00F0FF);
  box-shadow: 0 0 12px #00F0FF;
  animation: rs-loadFill 3.2s ease-out forwards;
}
`

/**
 * Initial load / route-change splash: teal radial backdrop, pulsing app
 * emblem, and a progress bar.
 *
 * Native (Android APK): the Capacitor SplashScreen plugin keeps its native
 * splash up until this component mounts and the animated web splash is
 * ready — then we call SplashScreen.hide() so the handoff native -> web is
 * seamless. On the web the plugin is simply unavailable and is skipped.
 */
export function TVLoader() {
  const pathname = usePathname()
  const [isLoading, setIsLoading] = useState(true)

  // Hide the NATIVE splash as soon as this component (and its animated web
  // splash) has rendered. launchAutoHide is false, so without this call the
  // native splash would never go away on the APK.
  useEffect(() => {
    let cancelled = false

    async function hideNativeSplash() {
      try {
        const { SplashScreen } = await import("@capacitor/splash-screen")
        if (!cancelled) {
          await SplashScreen.hide({ fadeOutDuration: 350 })
        }
      } catch {
        // Not running inside Capacitor (plain web build) — nothing to hide.
      }
    }

    void hideNativeSplash()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setIsLoading(true)
    const timer = setTimeout(() => setIsLoading(false), SPLASH_MS)
    return () => clearTimeout(timer)
  }, [pathname])

  if (!isLoading) {
    return null
  }

  return (
    <div className="rs-splash" aria-hidden="true">
      <style>{SPLASH_CSS}</style>

      <div className="rs-splash-emblem-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon.png"
          alt=""
          className="rs-splash-emblem"
          draggable={false}
        />
        <h1 className="rs-splash-title">RADSTASH</h1>
      </div>

      <div className="rs-splash-loader">
        <div className="rs-splash-track">
          <div className="rs-splash-bar" />
        </div>
      </div>
    </div>
  )
}
