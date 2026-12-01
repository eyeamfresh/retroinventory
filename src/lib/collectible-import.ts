/**
 * Excel import for the collection.
 *
 * The template is a single flat sheet whose first row is a header. Column
 * order is flexible: headers are matched by name (so a file edited by hand
 * still works), falling back to the template order when no header row is
 * found.
 *
 * Numbers follow the workspace convention: a comma is a decimal point
 * ("1,234" -> 1.234), and when both separators appear the rightmost one is
 * the decimal point ("1.234,56" -> 1234.56).
 */

export const COLLECTIBLE_IMPORT_COLUMNS = [
  "Name",
  "Category",
  "Condition",
  "Quantity",
  "Acquired",
  "Purchase Price",
  "Current Value",
  "Currency",
  "Storage Location",
  "Barcode",
  "Favorite",
  "Description",
  "Notes",
] as const

export type CollectibleImportRow = {
  name: string
  category: string
  condition: string
  quantity: number
  acquiredAt: string | null
  purchasePrice: number | null
  currentValue: number | null
  currency: string
  storageLocation: string
  barcode: string
  favorite: boolean
  description: string
  notes: string
}

export type ImportParseError = { row: number; message: string }

export type CollectibleImportResult = {
  ok: boolean
  inserted: number
  updated: number
  skipped: number
  errors: ImportParseError[]
  error?: string
}

type Field = keyof CollectibleImportRow
type ColumnMap = Record<Field, number>

/** Template order, used when a sheet has no recognizable header row. */
export const DEFAULT_COLLECTIBLE_COLUMN_MAP: ColumnMap = {
  name: 0,
  category: 1,
  condition: 2,
  quantity: 3,
  acquiredAt: 4,
  purchasePrice: 5,
  currentValue: 6,
  currency: 7,
  storageLocation: 8,
  barcode: 9,
  favorite: 10,
  description: 11,
  notes: 12,
}

const FIELD_ALIASES: Record<Field, string[]> = {
  name: ["name", "title", "collectible", "item", "itemname"],
  category: ["category", "type", "collection", "series"],
  condition: ["condition", "grade", "quality"],
  quantity: ["quantity", "qty", "count", "copies"],
  acquiredAt: ["acquired", "acquireddate", "purchase date", "purchasedate", "date"],
  purchasePrice: ["purchaseprice", "paid", "cost", "pricepaid", "boughtfor"],
  currentValue: ["currentvalue", "value", "marketvalue", "estimatedvalue", "price"],
  currency: ["currency", "cur", "crcy"],
  storageLocation: ["storagelocation", "storage", "location", "shelf", "box", "bin"],
  barcode: ["barcode", "upc", "ean", "gtin", "sku"],
  favorite: ["favorite", "favourite", "starred"],
  description: ["description", "desc", "details", "summary"],
  notes: ["notes", "note", "comments", "remarks"],
}

function asText(value: unknown): string {
  if (value === null || value === undefined) {
    return ""
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10)
  }

  if (typeof value === "number") {
    return String(value)
  }

  return String(value).trim()
}

/**
 * Parse a number that may be numeric cell data, plain text, currency text, or
 * a comma-decimal string. Returns null for blanks and unparseable values.
 */
export function parseImportNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null
  }

  if (typeof value !== "string") {
    return null
  }

  let normalized = value
    .trim()
    .replace(/\s/g, "")
    .replace(/[^0-9.,-]/g, "")

  if (
    !normalized ||
    normalized === "-" ||
    normalized === "." ||
    normalized === ","
  ) {
    return null
  }

  const hasDot = normalized.includes(".")
  const hasComma = normalized.includes(",")

  if (hasDot && hasComma) {
    // "1.234,56" -> 1234.56 · "1,234.56" -> 1234.56
    const decimal = normalized.lastIndexOf(".") > normalized.lastIndexOf(",") ? "." : ","
    const thousands = decimal === "." ? "," : "."
    normalized = normalized.split(thousands).join("")
    if (decimal === ",") {
      normalized = normalized.replace(",", ".")
    }
  } else if (hasComma) {
    normalized = normalized.replace(/,/g, ".")
  }

  const parsed = Number(normalized)

  return Number.isFinite(parsed) ? parsed : null
}

/** Accepts a Date cell, an Excel serial date, or common text date formats. */
export function parseImportDate(value: unknown): string | null {
  if (value === null || value === undefined || value === "") {
    return null
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10)
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    // Excel serial date (1900 date system).
    const ms = Date.UTC(1899, 11, 30) + Math.round(value) * 86_400_000
    const date = new Date(ms)

    return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10)
  }

  const text = asText(value)

  if (!text) {
    return null
  }

  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`
  }

  const yearOnly = text.match(/^(\d{4})$/)
  if (yearOnly) {
    return `${yearOnly[1]}-01-01`
  }

  // 12/31/1999 (US) or 31.12.1999 / 31/12/1999 (rest of world).
  const slash = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (slash) {
    const [, a, b, year] = slash
    const month = Number(a) > 12 ? b : a
    const day = Number(a) > 12 ? a : b
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
  }

  const dotted = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/)
  if (dotted) {
    const [, day, month, year] = dotted
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
  }

  return null
}

const CONDITION_BY_KEY: Record<string, string> = {
  mint: "Mint",
  mintcondition: "Mint",
  nearmint: "Near Mint",
  nm: "Near Mint",
  excellent: "Excellent",
  ex: "Excellent",
  good: "Good",
  fair: "Fair",
  poor: "Poor",
}

export function normalizeCondition(value: unknown): string {
  const text = asText(value)

  if (!text) {
    return ""
  }

  const key = text.toLowerCase().replace(/[^a-z]/g, "")

  return CONDITION_BY_KEY[key] ?? text.slice(0, 40)
}

function parseFavorite(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value
  }

  if (typeof value === "number") {
    return value === 1
  }

  const text = asText(value).toLowerCase()

  return ["y", "yes", "true", "1", "x", "★", "starred"].includes(text)
}

function normalizeHeaderKey(value: unknown): string {
  return asText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
}

/**
 * Recognize a header row and build a field -> column map from it. Returns null
 * when the row does not look like headers (a "Name" cell alone is not enough).
 */
export function mapImportHeaderRow(row: unknown[]): ColumnMap | null {
  const keys = row.map(normalizeHeaderKey)
  const map = { ...DEFAULT_COLLECTIBLE_COLUMN_MAP }
  let matched = 0

  for (const [field, aliases] of Object.entries(FIELD_ALIASES) as Array<
    [Field, string[]]
  >) {
    for (const alias of aliases) {
      const index = keys.indexOf(normalizeHeaderKey(alias))

      if (index !== -1) {
        map[field] = index
        matched += 1
        break
      }
    }
  }

  const hasName = FIELD_ALIASES.name.some((alias) =>
    keys.includes(normalizeHeaderKey(alias)),
  )

  return hasName && matched >= 2 ? map : null
}

function cellAt(row: unknown[], index: number | undefined): unknown {
  if (index === undefined || index < 0 || index >= row.length) {
    return null
  }

  return row[index]
}

export function mapImportRow(
  row: unknown[],
  columnMap: ColumnMap = DEFAULT_COLLECTIBLE_COLUMN_MAP,
): CollectibleImportRow {
  const quantityRaw = parseImportNumber(cellAt(row, columnMap.quantity))

  return {
    name: asText(cellAt(row, columnMap.name)).slice(0, 300),
    category: asText(cellAt(row, columnMap.category)).slice(0, 120),
    condition: normalizeCondition(cellAt(row, columnMap.condition)),
    quantity:
      quantityRaw === null ? 1 : Math.min(Math.max(Math.round(quantityRaw), 0), 1_000_000),
    acquiredAt: parseImportDate(cellAt(row, columnMap.acquiredAt)),
    purchasePrice: parseImportNumber(cellAt(row, columnMap.purchasePrice)),
    currentValue: parseImportNumber(cellAt(row, columnMap.currentValue)),
    currency: (asText(cellAt(row, columnMap.currency)) || "USD").slice(0, 10),
    storageLocation: asText(cellAt(row, columnMap.storageLocation)).slice(0, 120),
    barcode: asText(cellAt(row, columnMap.barcode)).slice(0, 100),
    favorite: parseFavorite(cellAt(row, columnMap.favorite)),
    description: asText(cellAt(row, columnMap.description)).slice(0, 2000),
    notes: asText(cellAt(row, columnMap.notes)).slice(0, 4000),
  }
}

function unwrapRows(data: unknown[][]): unknown[][] {
  // Some readers wrap the whole sheet in a single row.
  if (
    data.length === 1 &&
    Array.isArray(data[0]) &&
    Array.isArray((data[0] as unknown[])[0])
  ) {
    return data[0] as unknown[][]
  }

  return data
}

export function parseCollectibleSheet(data: unknown[][]): {
  rows: CollectibleImportRow[]
  errors: ImportParseError[]
} {
  const rows: CollectibleImportRow[] = []
  const errors: ImportParseError[] = []
  const sheet = unwrapRows(data)

  let columnMap: ColumnMap | null = null

  sheet.forEach((cells, index) => {
    const rowNumber = index + 1
    const headerMap = mapImportHeaderRow(cells)

    if (headerMap) {
      columnMap = headerMap
      return
    }

    if (!columnMap) {
      // Before any header row: only accept rows that look like data in the
      // template order, so a title/banner row is ignored.
      const firstCell = asText(cells[0])

      if (!firstCell) {
        return
      }

      columnMap = DEFAULT_COLLECTIBLE_COLUMN_MAP
    }

    const mapped = mapImportRow(cells, columnMap)

    if (!mapped.name) {
      if (cells.some((cell) => asText(cell) !== "")) {
        errors.push({ row: rowNumber, message: "Name is empty." })
      }

      return
    }

    rows.push(mapped)
  })

  return { rows, errors }
}
