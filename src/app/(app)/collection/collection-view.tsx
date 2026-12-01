"use client"

import * as React from "react"
import {
  Edit,
  ImagesIcon,
  ImageOff,
  ScanLine,
  Search,
  Star,
  StarOff,
  Trash2,
  Upload,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import {
  deleteCollectibleClient,
  toggleCollectibleFavoriteClient as toggleFavoriteClient,
} from "@/lib/collectibles-client"
import { CollectibleFormDialog } from "./collectible-form-dialog"
import { DiecastSearchDialog } from "./diecast-search-dialog"
import { ImportDialog } from "./import-dialog"
import { ScannerDialog } from "./scanner-dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import type { StoredCollectible } from "@/lib/collectibles-client"
import type { DiecastSearchResult } from "@/lib/diecast-client"
import { formatMoney } from "@/lib/format"

/** Editorial color blocks used for catalogue metadata. */
const RETRO_CHIP_PALETTES = [
  { bg: "bg-cyan-200", text: "text-cyan-950" },
  { bg: "bg-pink-200", text: "text-pink-950" },
  { bg: "bg-blue-200", text: "text-blue-950" },
  { bg: "bg-yellow-200", text: "text-yellow-950" },
  { bg: "bg-violet-200", text: "text-violet-950" },
  { bg: "bg-lime-200", text: "text-lime-950" },
]

const CONDITION_CHIP: Record<string, { bg: string; text: string }> = {
  Mint: { bg: "bg-lime-200", text: "text-lime-950" },
  "Near Mint": { bg: "bg-emerald-200", text: "text-emerald-950" },
  Excellent: { bg: "bg-cyan-200", text: "text-cyan-950" },
  Good: { bg: "bg-yellow-200", text: "text-yellow-950" },
  Fair: { bg: "bg-orange-200", text: "text-orange-950" },
  Poor: { bg: "bg-pink-200", text: "text-pink-950" },
}

const EMPTY_CHIP = { bg: "bg-violet-200", text: "text-violet-950" }

function chipClasses(key: string) {
  return RETRO_CHIP_PALETTES[
    Math.abs(key.split("").reduce((a, b) => (a * 31 + b.charCodeAt(0)) | 0, 7)) %
      RETRO_CHIP_PALETTES.length
  ]
}

function chipFor(collectible: StoredCollectible) {
  return collectible.category ? chipClasses(collectible.category) : EMPTY_CHIP
}

function chipForCondition(condition: string) {
  return CONDITION_CHIP[condition] ?? EMPTY_CHIP
}

function nameFirstLetter(name: string): string {
  const first = name.trim()[0]?.toUpperCase() ?? ""

  return /^[A-Z]/.test(first) ? first : "#"
}

function sectionRank(letter: string): number {
  if (letter === "#") {
    return -1
  }

  return letter.charCodeAt(0) - 65
}

function acquiredYear(collectible: StoredCollectible): string | null {
  if (!collectible.acquiredAt) {
    return null
  }

  const year = collectible.acquiredAt.slice(0, 4)

  return /^\d{4}$/.test(year) ? year : null
}

export function CollectionView({
  collectibles,
  userId,
  onRefresh,
  onSynced,
}: {
  collectibles: StoredCollectible[]
  userId: string
  onRefresh?: () => void
  onSynced?: () => void
}) {
  const router = useRouter()
  const [query, setQuery] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState("all")
  const [addOpen, setAddOpen] = React.useState(false)
  const [editTarget, setEditTarget] = React.useState<StoredCollectible | null>(
    null,
  )
  const [scanOpen, setScanOpen] = React.useState(false)
  const [importOpen, setImportOpen] = React.useState(false)
  const [diecastSearchOpen, setDiecastSearchOpen] = React.useState(false)
  const [diecastPrefilled, setDiecastPrefilled] = React.useState<
    StoredCollectible | null
  >(null)
  const [deleteTarget, setDeleteTarget] = React.useState<
    StoredCollectible | null
  >(null)
  const [isDeleting, startDelete] = React.useTransition()

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const action = new URLSearchParams(window.location.search).get("action")
      if (action === "add") setAddOpen(true)
      if (action === "scan") setScanOpen(true)
      if (action === "search") setDiecastSearchOpen(true)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  const categories = React.useMemo(() => {
    const set = new Set<string>()

    collectibles.forEach((c) => {
      if (c.category) {
        set.add(c.category)
      }
    })

    return [...set].sort((a, b) => a.localeCompare(b))
  }, [collectibles])

  const filtered = React.useMemo(() => {
    const search = query.trim().toLowerCase()

    return collectibles.filter((collectible) => {
      if (categoryFilter !== "all" && collectible.category !== categoryFilter) {
        return false
      }

      if (!search) {
        return true
      }

      return [
        collectible.name,
        collectible.category,
        collectible.condition,
        collectible.barcode,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search)
    })
  }, [collectibles, query, categoryFilter])

  const sorted = React.useMemo(
    () =>
      [...filtered].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
      ),
    [filtered],
  )

  const sections = React.useMemo(() => {
    const byLetter = new Map<string, StoredCollectible[]>()

    for (const collectible of sorted) {
      const letter = nameFirstLetter(collectible.name)
      const group = byLetter.get(letter) ?? []
      group.push(collectible)
      byLetter.set(letter, group)
    }

    return [...byLetter.entries()]
      .sort(
        ([a], [b]) =>
          sectionRank(a) - sectionRank(b) || a.localeCompare(b),
      )
      .map(([letter, items]) => ({ letter, items }))
      .filter((group) => group.items.length > 0)
  }, [sorted])

  const letters = sections.map((section) => section.letter)

  function scrollToSection(letter: string) {
    document
      .getElementById(`collection-section-${letter}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  async function handleFavorite(
    collectible: StoredCollectible,
    favorite: boolean,
  ) {
    const changes = await toggleFavoriteClient(
      userId,
      collectible.id,
      favorite,
      new Date().toISOString(),
    )

    if (changes === 0) {
      toast.error("The favorite could not be updated.")
      return
    }

    onRefresh?.()
    router.refresh()
  }

  function handleDiecastSelect(
    result: DiecastSearchResult,
    imageDataUrl: string | null,
  ) {
    setDiecastPrefilled({
      id: "",
      userId: "",
      name: result.name,
      category: result.manufacturer,
      image: imageDataUrl ?? null,
      description: result.description,
      quantity: 1,
      condition: "Mint",
      acquiredAt: result.year ? `${result.year}-01-01` : null,
      purchasePrice: null,
      currentValue: null,
      currency: "USD",
      storageLocation: "",
      favorite: false,
      barcode: null,
      notes: `Source: ${result.source} — ${result.sourceUrl}`,
      createdAt: "",
      updatedAt: "",
    })
    setDiecastSearchOpen(false)
    setAddOpen(true)
  }

  function handleDelete() {
    if (!deleteTarget) {
      return
    }

    const target = deleteTarget

    startDelete(async () => {
      const changes = await deleteCollectibleClient(userId, target.id)

      if (changes > 0) {
        toast.success(`${target.name} removed`)
        setDeleteTarget(null)
        onRefresh?.()
        router.refresh()
      } else {
        toast.error("The collectible could not be deleted.")
      }
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="page-heading-actions">
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
            <Upload data-icon="inline-start" />
            Import XLSX
          </Button>
          <Button variant="outline" size="sm" onClick={() => setScanOpen(true)}>
            <ScanLine data-icon="inline-start" />
            Scan
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setDiecastSearchOpen(true)}
          >
            <Search data-icon="inline-start" />
            Search diecast
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Star data-icon="inline-start" />
            Add collectible
          </Button>
        </div>
      </div>

      <div className="collection-toolbar">
        <div className="relative w-full max-w-md flex-1 sm:min-w-72">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, category, condition, or barcode"
            aria-label="Search collection"
            className="h-10 pl-9"
          />
        </div>
        <Select
          value={categoryFilter}
          onValueChange={(value) => setCategoryFilter(String(value ?? "all"))}
          items={[
            { value: "all", label: `All categories (${categories.length + 1})` },
            ...categories.map((category) => ({ value: category, label: category })),
          ]}
        >
          <SelectTrigger aria-label="Filter by category" className="h-10 w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories ({categories.length + 1})</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto hidden text-[10px] font-extrabold tracking-[0.14em] text-muted-foreground uppercase lg:block">
          {sections.length} catalogue sections
        </span>
      </div>

      {sections.length === 0 ? (
        <Empty className="border-2 border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              {query || categoryFilter !== "all" ? <ImageOff /> : <ImagesIcon />}
            </EmptyMedia>
            <EmptyTitle>
              {query || categoryFilter !== "all" ? "No matches" : "Collection empty"}
            </EmptyTitle>
            <EmptyDescription>
              {query || categoryFilter !== "all"
                ? "Try a different search or clear the category filter."
                : "Start adding your first collectible with the button above."}
            </EmptyDescription>
          </EmptyHeader>
          {(query || categoryFilter !== "all") && collectibles.length === 0 ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setQuery("")
                setCategoryFilter("all")
              }}
            >
              Clear filters
            </Button>
          ) : (
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Star data-icon="inline-start" />
              Add collectible
            </Button>
          )}
        </Empty>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-[9fr_1fr]">
            <div className="collection-sheet">
              {sections.map((section) => (
                <div
                  key={section.letter}
                  id={`collection-section-${section.letter}`}
                  className="collection-section"
                >
                  <div className="collection-letter-band">
                    <span>{section.letter}</span>
                    <span className="text-[0.62rem] tracking-[0.14em]">
                      {section.items.length} {section.items.length === 1 ? "record" : "records"}
                    </span>
                  </div>
                  {section.items.map((collectible) => {
                    const categoryChip = chipFor(collectible)

                    return (
                      <div
                        key={collectible.id}
                        className="collection-item"
                      >
                        <div className="collection-image">
                          {collectible.image ? (
                            <img
                              src={collectible.image}
                              alt=""
                              className="size-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <ImagesIcon className="size-12" />
                          )}
                        </div>
                        <div className="collection-item-copy">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditTarget(collectible)}
                              className="group/name flex min-w-0 items-center gap-2 text-left"
                            >
                              <h3 className="collection-item-name group-hover/name:underline group-hover/name:decoration-2 group-hover/name:underline-offset-4">
                                {collectible.name}
                              </h3>
                              {collectible.favorite ? (
                                <Star className="size-3.5 shrink-0 text-blue-700" />
                              ) : null}
                            </button>
                            <button
                              type="button"
                              aria-label={`Favorite ${collectible.name}`}
                              onClick={() =>
                                handleFavorite(collectible, !collectible.favorite)
                              }
                              className={`shrink-0 ${
                                collectible.favorite ? "text-blue-700" : "text-[#4b3157] hover:text-black"
                              }`}
                            >
                              {collectible.favorite ? (
                                <Star className="size-4" />
                              ) : (
                                <StarOff className="size-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              aria-label={`Edit ${collectible.name}`}
                              onClick={() => setEditTarget(collectible)}
                              className="shrink-0 text-[#4b3157] hover:text-black"
                            >
                              <Edit className="size-4" aria-hidden="true" />
                              <span className="sr-only">Edit</span>
                            </button>
                          </div>
                          <div className="collection-item-meta">
                            <Badge className={`${categoryChip.bg} ${categoryChip.text}`}>
                              {collectible.category || "Other"}
                            </Badge>
                            <Badge className={`${chipForCondition(collectible.condition).bg} ${chipForCondition(collectible.condition).text}`}>
                              {collectible.condition || "Uncategorized"}
                            </Badge>
                            {collectible.currentValue !== null ? (
                              <span className="font-display font-black tracking-wide uppercase">
                                {collectible.currency || "USD"} {formatMoney(collectible.currentValue)}
                              </span>
                            ) : null}
                            {acquiredYear(collectible) ? (
                              <span>Acquired {acquiredYear(collectible)}</span>
                            ) : null}
                            {collectible.quantity > 1 ? (
                              <span>Qty {collectible.quantity}</span>
                            ) : null}
                            {collectible.storageLocation ? (
                              <span className="max-w-48 truncate">{collectible.storageLocation}</span>
                            ) : null}
                          </div>
                          {collectible.description ? (
                            <p className="collection-item-description">
                              {collectible.description}
                            </p>
                          ) : null}
                        </div>
                        <Button
                          variant="destructive"
                          size="icon-sm"
                          onClick={() => setDeleteTarget(collectible)}
                          aria-label={`Delete ${collectible.name}`}
                          className="shrink-0"
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>

            <div className="hidden md:flex">
              <nav aria-label="Jump to letter" className="collection-index-rail w-full">
                {letters.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    aria-label={`Jump to ${letter}`}
                    onClick={() => scrollToSection(letter)}
                    className="w-full"
                  >
                    {letter}
                  </button>
                ))}
              </nav>
            </div>
          </div>
        </>
      )}

      <CollectibleFormDialog
        open={addOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDiecastPrefilled(null)
            // Refresh the list after a successful add (dialog closes on save).
            onRefresh?.()
          }
          setAddOpen(open)
        }}
        prefilled={diecastPrefilled}
        userId={userId}
      />
      <CollectibleFormDialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditTarget(null)
            // Refresh the list after a successful edit (dialog closes on save).
            onRefresh?.()
          }
        }}
        collectible={editTarget}
        userId={userId}
      />
      <ScannerDialog
        open={scanOpen}
        onOpenChange={setScanOpen}
        collectibles={collectibles}
        userId={userId}
      />
      <ImportDialog open={importOpen} onOpenChange={setImportOpen} userId={userId} />
      <DiecastSearchDialog
        open={diecastSearchOpen}
        onOpenChange={setDiecastSearchOpen}
        onSelect={handleDiecastSelect}
      />

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete collectible?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `"${deleteTarget.name}" will be removed from your collection permanently. This cannot be undone.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              <Trash2 data-icon="inline-start" />
              {isDeleting ? "Removing" : "Remove collectible"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
