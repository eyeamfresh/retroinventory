"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"

import { requireUser } from "@/lib/auth"
import { getData } from "@/lib/data"
import type { NewCollectible, UpdateCollectible } from "@/lib/data"
import type { CollectibleImportResult } from "@/lib/collectible-import"
import type { DiecastSearchResult } from "@/lib/diecast-crawler"
import { searchDiecastCars as crawlDiecastCars } from "@/lib/diecast-crawler"
import { collectibleSchema } from "@/lib/validators"

export type CollectibleFormState = { ok: boolean; error?: string } | null

function revalidateCollection() {
  revalidatePath("/collection")
  revalidatePath("/")
}

function toMoney(value: FormDataEntryValue | null): number | null {
  const trimmed = String(value ?? "").trim().replace(",", ".")

  if (!trimmed) {
    return null
  }

  const num = Number(trimmed)

  return Number.isFinite(num) && num >= 0 ? num : null
}

function toQuantity(value: FormDataEntryValue | null): number {
  const raw = String(value ?? "").trim()

  if (!raw) {
    return 1
  }

  const num = Number(raw)

  if (!Number.isFinite(num) || num < 0) {
    return 1
  }

  return Math.round(num)
}

function toImage(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string" || !value.startsWith("data:image/")) {
    return null
  }

  if (value.length > 500_000) {
    return null
  }

  return value
}

function toDate(value: FormDataEntryValue | null): string {
  return String(value ?? "").trim().slice(0, 10)
}

function parseFormData(formData: FormData) {
  return collectibleSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    category: String(formData.get("category") ?? ""),
    description: String(formData.get("description") ?? ""),
    image: toImage(formData.get("image")),
    quantity: toQuantity(formData.get("quantity")),
    condition: String(formData.get("condition") ?? "Mint"),
    acquiredAt: toDate(formData.get("acquiredAt")),
    purchasePrice: toMoney(formData.get("purchasePrice")),
    currentValue: toMoney(formData.get("currentValue")),
    currency: String(formData.get("currency") ?? "USD"),
    storageLocation: String(formData.get("storageLocation") ?? ""),
    favorite: formData.has("favorite"),
    barcode: String(formData.get("barcode") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  })
}

export async function createCollectible(
  _previousState: CollectibleFormState,
  formData: FormData,
): Promise<CollectibleFormState> {
  const user = await requireUser()
  const data = await getData()

  const parsed = parseFormData(formData)

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the details.",
    }
  }

  const barcode = String(formData.get("barcode") ?? "").trim().slice(0, 100)
  const now = new Date().toISOString()

  try {
    await data.insertCollectible(user.id, {
      id: randomUUID(),
      name: parsed.data.name,
      category: parsed.data.category,
      image: parsed.data.image,
      description: parsed.data.description,
      quantity: parsed.data.quantity,
      condition: parsed.data.condition,
      acquiredAt: parsed.data.acquiredAt || null,
      purchasePrice: parsed.data.purchasePrice,
      currentValue: parsed.data.currentValue,
      currency: parsed.data.currency,
      storageLocation: parsed.data.storageLocation,
      favorite: parsed.data.favorite,
      barcode: barcode || null,
      notes: parsed.data.notes,
      now,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"

    if (message.includes("barcode")) {
      return {
        ok: false,
        error: "That barcode is already assigned to another collectible.",
      }
    }

    return { ok: false, error: "The collectible could not be saved." }
  }

  revalidateCollection()

  return { ok: true }
}

export async function updateCollectible(
  _previousState: CollectibleFormState,
  formData: FormData,
  id: string,
): Promise<CollectibleFormState> {
  const user = await requireUser()
  const data = await getData()

  const parsed = parseFormData(formData)

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the details.",
    }
  }

  const existing = await data.getCollectibleById(user.id, id)

  if (!existing) {
    return { ok: false, error: "This collectible was not found." }
  }

  const barcode = String(formData.get("barcode") ?? "").trim().slice(0, 100)
  const now = new Date().toISOString()

  const update: UpdateCollectible = {
    id,
    name: parsed.data.name,
    category: parsed.data.category,
    image: parsed.data.image,
    description: parsed.data.description,
    quantity: parsed.data.quantity,
    condition: parsed.data.condition,
    acquiredAt: parsed.data.acquiredAt || null,
    purchasePrice: parsed.data.purchasePrice,
    currentValue: parsed.data.currentValue,
    currency: parsed.data.currency,
    storageLocation: parsed.data.storageLocation,
    favorite: parsed.data.favorite,
    barcode: barcode || null,
    notes: parsed.data.notes,
    now,
  }

  try {
    const changes = await data.updateCollectible(user.id, update)

    if (changes === 0) {
      return { ok: false, error: "This collectible was not found." }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"

    if (message.includes("barcode")) {
      return {
        ok: false,
        error: "That barcode is already assigned to another collectible.",
      }
    }

    return { ok: false, error: "The collectible could not be saved." }
  }

  revalidateCollection()

  return { ok: true }
}

export async function toggleCollectibleFavorite(
  id: string,
  favorite: boolean,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser()
  const data = await getData()

  const changes = await data.setCollectibleFavorite(
    user.id,
    id,
    favorite,
    new Date().toISOString(),
  )

  if (changes === 0) {
    return { ok: false, error: "Collectible not found." }
  }

  revalidateCollection()

  return { ok: true }
}

export async function setCollectibleBarcode(
  id: string,
  barcode: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser()
  const data = await getData()

  const trimmed = barcode.trim().slice(0, 100)

  try {
    await data.setCollectibleBarcode(
      user.id,
      id,
      trimmed || null,
      new Date().toISOString(),
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"

    if (message.includes("barcode")) {
      return {
        ok: false,
        error: "That barcode is already assigned to another collectible.",
      }
    }

    return { ok: false, error: "The barcode could not be saved." }
  }

  revalidateCollection()

  return { ok: true }
}

export async function updateCollectibleQuantity(
  id: string,
  quantity: number,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser()
  const data = await getData()

  if (!id) {
    return { ok: false, error: "Collectible id is required." }
  }

  if (!Number.isFinite(quantity) || quantity < 0) {
    return { ok: false, error: "Quantity must be zero or more." }
  }

  if (quantity > 1_000_000_000) {
    return { ok: false, error: "Quantity value is too large." }
  }

  const changes = await data.updateCollectibleQuantity(
    user.id,
    id,
    Math.round(quantity),
    new Date().toISOString(),
  )

  if (changes === 0) {
    return { ok: false, error: "Collectible not found." }
  }

  revalidateCollection()

  return { ok: true }
}

export async function deleteCollectible(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser()
  const data = await getData()

  if (!id) {
    return { ok: false, error: "Collectible id is required." }
  }

  const changes = await data.deleteCollectible(user.id, id)

  if (changes === 0) {
    return { ok: false, error: "Collectible not found." }
  }

  revalidateCollection()

  return { ok: true }
}

export async function deleteCollectibles(
  ids: string[],
): Promise<{ ok: boolean; deleted: number; error?: string }> {
  const user = await requireUser()
  const data = await getData()

  if (!Array.isArray(ids) || ids.length === 0) {
    return { ok: false, deleted: 0, error: "No collectibles were selected." }
  }

  const unique = [...new Set(ids)].filter(Boolean).slice(0, 1000)

  try {
    const deleted = await data.deleteCollectibles(user.id, unique)

    if (deleted > 0) {
      revalidateCollection()
    }

    return { ok: true, deleted }
  } catch {
    return { ok: false, deleted: 0, error: "The collectibles could not be deleted." }
  }
}

const MAX_IMPORT_ROWS = 1000

/**
 * Bulk add from an Excel sheet (rows are parsed in the browser and sent here).
 *
 * A row with a barcode that already exists in the collection updates that
 * collectible — its photo is kept — so re-uploading a corrected sheet does
 * not create duplicates. Rows without a barcode are always added.
 */
export async function importCollectibles(
  rows: unknown,
): Promise<CollectibleImportResult> {
  const user = await requireUser()
  const data = await getData()

  const empty = {
    ok: false,
    inserted: 0,
    updated: 0,
    skipped: 0,
    errors: [] as CollectibleImportResult["errors"],
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    return { ...empty, error: "No rows were found in the file." }
  }

  if (rows.length > MAX_IMPORT_ROWS) {
    return {
      ...empty,
      error: `That file has more than ${MAX_IMPORT_ROWS} rows. Split it into smaller files.`,
    }
  }

  const existing = await data.listCollectibles(user.id)
  const byBarcode = new Map(
    existing
      .filter((collectible) => collectible.barcode)
      .map((collectible) => [collectible.barcode!.toLowerCase(), collectible]),
  )

  const now = new Date().toISOString()
  const seenBarcodes = new Set<string>()
  const inserts: NewCollectible[] = []
  const updates: Array<{ rowNumber: number; update: UpdateCollectible }> = []
  const errors: CollectibleImportResult["errors"] = []

  rows.forEach((raw, index) => {
    const rowNumber = index + 2
    const row = (raw ?? {}) as Record<string, unknown>
    const barcode = String(row.barcode ?? "").trim().slice(0, 100)

    const parsed = collectibleSchema.safeParse({
      name: String(row.name ?? ""),
      category: String(row.category ?? ""),
      description: String(row.description ?? ""),
      image: null,
      quantity: Number(row.quantity ?? 1),
      condition: String(row.condition ?? "Mint"),
      acquiredAt: String(row.acquiredAt ?? ""),
      purchasePrice:
        row.purchasePrice === null || row.purchasePrice === undefined
          ? null
          : Number(row.purchasePrice),
      currentValue:
        row.currentValue === null || row.currentValue === undefined
          ? null
          : Number(row.currentValue),
      currency: String(row.currency ?? "USD"),
      storageLocation: String(row.storageLocation ?? ""),
      favorite: Boolean(row.favorite),
      barcode,
      notes: String(row.notes ?? ""),
    })

    if (!parsed.success) {
      errors.push({
        row: rowNumber,
        message: parsed.error.issues[0]?.message ?? "Row could not be validated.",
      })
      return
    }

    const key = barcode.toLowerCase()

    if (key) {
      if (seenBarcodes.has(key)) {
        errors.push({
          row: rowNumber,
          message: `Barcode ${barcode} appears more than once in this file.`,
        })
        return
      }

      seenBarcodes.add(key)
    }

    const value = parsed.data
    const base = {
      name: value.name,
      category: value.category,
      description: value.description,
      quantity: value.quantity,
      condition: value.condition,
      acquiredAt: value.acquiredAt || null,
      purchasePrice: value.purchasePrice,
      currentValue: value.currentValue,
      currency: value.currency,
      storageLocation: value.storageLocation,
      favorite: value.favorite,
      barcode: barcode || null,
      notes: value.notes,
      now,
    }

    const match = key ? byBarcode.get(key) : undefined

    if (match) {
      updates.push({
        rowNumber,
        update: { ...base, id: match.id, image: match.image },
      })
    } else {
      inserts.push({ ...base, id: randomUUID(), image: null })
    }
  })

  try {
    if (inserts.length > 0) {
      await data.insertCollectibles(user.id, inserts)
    }
  } catch (error) {
    console.error(
      "[import] insert failed:",
      error instanceof Error ? error.message : error,
    )

    return {
      ...empty,
      skipped: rows.length,
      errors,
      error: "The rows could not be saved. No collectibles were added.",
    }
  }

  let updated = 0

  for (const { rowNumber, update } of updates) {
    try {
      const changed = await data.updateCollectible(user.id, update)

      if (changed === 0) {
        errors.push({ row: rowNumber, message: "Collectible no longer exists." })
      } else {
        updated += 1
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : ""

      errors.push({
        row: rowNumber,
        message: message.includes("barcode")
          ? "That barcode is already assigned to another collectible."
          : "This row could not be saved.",
      })
    }
  }

  const inserted = inserts.length
  const skipped = rows.length - inserted - updated

  if (inserted > 0 || updated > 0) {
    revalidateCollection()
  }

  return {
    ok: inserted + updated > 0,
    inserted,
    updated,
    skipped,
    errors,
    error:
      inserted + updated === 0
        ? "None of the rows could be imported."
        : undefined,
  }
}

export type SearchDiecastCarsState = {
  ok: boolean
  results: DiecastSearchResult[]
  error?: string
} | null

export async function searchDiecastCars(
  _previousState: SearchDiecastCarsState,
  formData: FormData,
): Promise<SearchDiecastCarsState> {
  await requireUser()

  const query = String(formData.get("query") ?? "").trim()

  if (!query) {
    return { ok: false, results: [], error: "Enter a model, year, or series to search." }
  }

  if (query.length < 2) {
    return { ok: false, results: [], error: "Type at least two characters." }
  }

  try {
    const results = await crawlDiecastCars(query)

    return {
      ok: true,
      results,
      error: results.length === 0 ? "No diecast cars matched that search." : undefined,
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"

    return {
      ok: false,
      results: [],
      error: `The diecast search could not complete: ${message}`,
    }
  }
}
