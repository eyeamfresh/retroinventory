import "server-only"

/**
 * Diecast car crawler.
 *
 * Searches public diecast reference wikis (MediaWiki-powered) for Hot Wheels,
 * Matchbox and CardTuned diecast cars using partial info, and returns normalized
 * results (name, series, year, manufacturer, image, description).
 *
 * MediaWiki's API returns JSON, so this works on Cloudflare Workers / edge
 * without a headless browser. Each source is wrapped in its own try/catch so a
 * single down or slow site never breaks the whole search.
 */

export type DiecastManufacturer = "Hot Wheels" | "Matchbox" | "CardTuned" | "Other"

export interface DiecastSearchResult {
  id: string
  name: string
  manufacturer: DiecastManufacturer
  series: string
  year: number | null
  imageUrl: string | null
  description: string
  sourceUrl: string
  source: string
}

interface MediaWikiPageSearch {
  title: string
  snippet: string
  pageid: number
}

interface MediaWikiSearchData {
  batchcomplete?: string
  query?: {
    search?: MediaWikiPageSearch[]
  }
}

interface MediaWikiPageInfoData {
  batchcomplete?: string
  query?: {
    pages?: Record<
      string,
      {
        title: string
        extract?: string
        thumbnail?: { source: string }
        pageimage?: string
        fullurl?: string
      }
    >
  }
}

const FETCH_TIMEOUT_MS = 15000
const MAX_RESULTS_PER_SOURCE = 8

const MANUFACTURER_BY_SOURCE: Record<string, DiecastManufacturer> = {
  "hotwheels.fandom.com": "Hot Wheels",
  "matchbox-cars.fandom.com": "Matchbox",
  "cardtuned.fandom.com": "CardTuned",
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return ""
  }
}

function manufacturerFor(url: string): DiecastManufacturer {
  const host = hostOf(url)
  return MANUFACTURER_BY_SOURCE[host] ?? "Other"
}

function cleanSnippet(snippet: string): string {
  return snippet
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function extractYear(text: string): number | null {
  const match = text.match(/\b(19[5-9][0-9]|20[0-2][0-9])\b/)
  if (!match) return null
  const year = Number(match[1])
  return year >= 1950 && year <= 2030 ? year : null
}

function slugId(name: string, source: string): string {
  return `${source}:${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "")}`
}

/** Fetch text with a hard timeout so one slow source can't stall the search. */
async function fetchText(url: string): Promise<string> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "RetroVault diecast crawler (contact: admin@collectibles.local)",
        Accept: "application/json, text/html, */*",
      },
    })

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }

    return await res.text()
  } finally {
    clearTimeout(timeout)
  }
}

/** Fetch JSON from a MediaWiki API endpoint. */
async function fetchJson<T>(url: string): Promise<T> {
  const text = await fetchText(url)
  return JSON.parse(text) as T
}

/**
 * Search a MediaWiki-powered diecast wiki and return normalized results.
 *
 * Uses the search API to find matching pages, then fetches page info (extract +
 * thumbnail) for each result so we return a description and image.
 */
async function mediaWikiSource(
  baseUrl: string,
  sourceName: string,
  query: string,
): Promise<DiecastSearchResult[]> {
  const manufacturer = manufacturerFor(baseUrl)
  const results: DiecastSearchResult[] = []

  try {
    const searchUrl =
      `${baseUrl}/api.php` +
      `?action=query&list=search&srsearch=${encodeURIComponent(query)}` +
      `&format=json&srlimit=${MAX_RESULTS_PER_SOURCE}&srnamespace=0`

    const data = await fetchJson<MediaWikiSearchData>(searchUrl)
    const pages = data.query?.search ?? []

    for (const page of pages) {
      const title = page.title
      const description = cleanSnippet(page.snippet)
      const year = extractYear(`${title} ${description}`)

      // Fetch page images + extract in one call.
      let imageUrl: string | null = null
      let pageDescription = description
      let sourceUrl = `${baseUrl}/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`

      try {
        const infoUrl =
          `${baseUrl}/api.php` +
          `?action=query&prop=extracts|pageimages&titles=${encodeURIComponent(title)}` +
          `&format=json&exintro=1&explaintext=1&exlimit=1&pithumbsize=200&pilimit=1`

        const info = await fetchJson<MediaWikiPageInfoData>(infoUrl)
        const pageEntry = info.query?.pages
          ? Object.values(info.query.pages)[0]
          : undefined

        if (pageEntry) {
          if (pageEntry.extract) {
            pageDescription = cleanSnippet(pageEntry.extract).slice(0, 600)
          }
          if (pageEntry.thumbnail?.source) {
            imageUrl = pageEntry.thumbnail.source
          } else if (pageEntry.pageimage) {
            imageUrl = `${baseUrl}/wiki/Special:FilePath/${encodeURIComponent(pageEntry.pageimage)}?width=200`
          }
          if (pageEntry.fullurl) {
            sourceUrl = pageEntry.fullurl
          }
        }
      } catch {
        // Page-info lookup failed — keep the search-result snippet.
      }

      results.push({
        id: slugId(title, sourceName),
        name: title,
        manufacturer,
        series: "",
        year,
        imageUrl,
        description: pageDescription || title,
        sourceUrl,
        source: sourceName,
      })

      if (results.length >= MAX_RESULTS_PER_SOURCE) {
        break
      }
    }
  } catch (error) {
    console.error(
      `[diecast-crawler] ${sourceName} failed:`,
      error instanceof Error ? error.message : error,
    )
  }

  return results
}

/**
 * Search diecast cars by partial info.
 *
 * Tries Hot Wheels, Matchbox and CardTuned fandom wikis in parallel, dedupes by
 * name, and returns a ranked list of matches. Returns an empty list when every
 * source fails.
 */
export async function searchDiecastCars(
  query: string,
): Promise<DiecastSearchResult[]> {
  const trimmed = query.trim()

  if (!trimmed) {
    return []
  }

  const sources: Array<Promise<DiecastSearchResult[]>> = [
    mediaWikiSource(
      "https://hotwheels.fandom.com",
      "Hot Wheels Wiki",
      trimmed,
    ),
    mediaWikiSource(
      "https://matchbox-cars.fandom.com",
      "Matchbox Wiki",
      trimmed,
    ),
    mediaWikiSource(
      "https://cardtuned.fandom.com",
      "CardTuned Wiki",
      trimmed,
    ),
  ]

  const sourceResults = await Promise.allSettled(sources)

  const all: DiecastSearchResult[] = []

  for (const result of sourceResults) {
    if (result.status === "fulfilled") {
      all.push(...result.value)
    }
  }

  // Deduplicate by name (case-insensitive), keep the first (best) match.
  const seen = new Set<string>()
  const unique: DiecastSearchResult[] = []

  for (const result of all) {
    const key = result.name.toLowerCase()
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    unique.push(result)
  }

  // Rank: exact/substring name matches first, then results with images, then
  // results with a known year.
  const q = trimmed.toLowerCase()
  unique.sort((a, b) => {
    const aName = a.name.toLowerCase()
    const bName = b.name.toLowerCase()

    const aExact = aName === q
    const bExact = bName === q
    if (aExact !== bExact) {
      return bExact ? 1 : -1
    }

    const aHasImage = a.imageUrl ? 1 : 0
    const bHasImage = b.imageUrl ? 1 : 0
    if (bHasImage !== aHasImage) {
      return bHasImage - aHasImage
    }

    const aHasYear = a.year ? 1 : 0
    const bHasYear = b.year ? 1 : 0
    if (bHasYear !== aHasYear) {
      return bHasYear - aHasYear
    }

    return a.name.localeCompare(b.name)
  })

  return unique.slice(0, 24)
}
