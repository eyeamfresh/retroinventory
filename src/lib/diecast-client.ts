"use client"

/**
 * Client-side diecast car search.
 *
 * Queries public Fandom MediaWiki APIs directly from the browser (no server
 * action needed), so it works in the static-exported APK when online.
 *
 * Each source is wrapped in try/catch so one failing source never breaks the
 * search.
 */

export type DiecastSearchResult = {
  id: string
  name: string
  manufacturer: string
  series: string
  year: string | null
  imageUrl: string | null
  description: string
  sourceUrl: string
  source: string
}

const SOURCES = [
  {
    name: "hotwheels",
    baseUrl: "https://hotwheels.fandom.com/api.php",
  },
  {
    name: "matchbox",
    baseUrl: "https://matchbox-cars.fandom.com/api.php",
  },
  {
    name: "cardtuned",
    baseUrl: "https://cardtuned.fandom.com/api.php",
  },
]

async function searchFandom(
  baseUrl: string,
  query: string,
  source: string,
): Promise<DiecastSearchResult[]> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10_000)

    const res = await fetch(
      `${baseUrl}?action=query&list=search&srsearch=${encodeURIComponent(
        query,
      )}&srlimit=20&format=json&origin=*`,
      {
        signal: controller.signal,
        headers: {
          "Accept": "application/json",
          "User-Agent": "RadStash/1.0 (https://radstash.eyeamfresh.blog)",
        },
      },
    )

    clearTimeout(timeout)

    if (!res.ok) {
      return []
    }

    const json = await res.json()
    const pages = (json.query?.search as any[]) ?? []

    return pages.map((page) => ({
      id: `${source}-${page.pageid}`,
      name: page.title,
      manufacturer: source === "cardtuned" ? "CardTuned" : source.charAt(0).toUpperCase() + source.slice(1),
      series: "",
      year: null,
      imageUrl: null,
      description: page.snippet ?? "",
      sourceUrl: `${baseUrl.replace("/api.php", "")}/index.php/${encodeURIComponent(page.title)}`,
      source,
    }))
  } catch {
    return []
  }
}

/** Search diecast cars across public Fandom wikis (client-side, online only). */
export async function searchDiecastCarsClient(
  query: string,
): Promise<DiecastSearchResult[]> {
  if (!query || query.length < 2) {
    return []
  }

  const results = await Promise.all(
    SOURCES.map((s) => searchFandom(s.baseUrl, query, s.name)),
  )

  const all = results.flat()

  // Dedup by name
  const seen = new Set<string>()
  const deduped = all.filter((r) => {
    const key = r.name.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  // Rank: exact match > has year > has image
  deduped.sort((a, b) => {
    const aExact = a.name.toLowerCase() === query.toLowerCase() ? 1 : 0
    const bExact = b.name.toLowerCase() === query.toLowerCase() ? 1 : 0
    if (bExact !== aExact) return bExact - aExact
    return 0
  })

  return deduped.slice(0, 20)
}
