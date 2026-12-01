"use client"

import * as React from "react"

/**
 * RetroVAULT page title banner.
 *
 * Renders the vault title illustration as a full-width ``. The same image
 * is used in both light and dark themes â€” it does not change with theme.
 * Accepts an optional title/subtitle rendered beneath the banner art.
 *
 * Place the banner image at public/images/banner-retrovault.png.
 */
export function Banner({
  title,
  subtitle,
  className,
}: {
  title?: string
  subtitle?: string
  className?: string
}) {
  return (
    <section
      className={React.useMemo(
        () => ["retro-banner", className].filter(Boolean).join(" "),
        [className],
      )}
    >
      <img
        src="/images/banner-retrovault.jpg"
        alt="RetroVault"
        className="retro-banner-image w-[80%] h-auto block max-h-[30vh] object-cover rounded-[16px] mx-auto"
        loading="eager"
        decoding="async"
      />
      {title || subtitle ? (
        <div className="retro-banner-copy">
          {title && <h1 className="retro-banner-title">{title}</h1>}
          {subtitle && <p className="retro-banner-subtitle">{subtitle}</p>}
        </div>
      ) : null}
    </section>
  )
}


