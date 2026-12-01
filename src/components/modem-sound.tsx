"use client"

import * as React from "react"

export function ModemSound() {
  const [hasPlayed, setHasPlayed] = React.useState(false)

  React.useEffect(() => {
    const handleClick = () => {
      if (hasPlayed) return
      const audio = new Audio("/modem-sound.mp3")
      audio.volume = 0.7
      audio.play().catch(() => {
        // Autoplay may be blocked, but this is triggered by user click so should work
      })
      setHasPlayed(true)
    }

    document.addEventListener("click", handleClick, { once: true })

    return () => {
      document.removeEventListener("click", handleClick)
    }
  }, [hasPlayed])

  return null
}
