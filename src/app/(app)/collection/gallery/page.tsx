"use client"

import * as React from "react"
import Link from "next/link"
import { ImageOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { StoredCollectible } from "@/lib/collectibles-client"
import {
  listCollectiblesClient,
  getCollectibleStatsClient,
} from "@/lib/collectibles-client"
import { SyncButton } from "@/components/sync/SyncButton"
import { localUserId } from "@/components/sync/SyncButton"
import { Banner } from "@/components/banner"

const ITEMS_PER_PAGE = 100

export default function GalleryPage() {
  const [collectibles, setCollectibles] = React.useState<StoredCollectible[]>(
    [],
  )
  const [mounted, setMounted] = React.useState(false)
  const userId = localUserId()
  const [page, setPage] = React.useState(1)
  const [totalPages, setTotalPages] = React.useState(1)

  React.useEffect(() => {
    setMounted(true)
    loadData()
  }, [])

  async function loadData() {
    const items = await listCollectiblesClient(userId)
    setCollectibles(items)
    const total = Math.max(1, Math.ceil(items.length / ITEMS_PER_PAGE))
    setTotalPages(total)
    if (page > total) setPage(total)
  }

  const clampedPage = Math.min(page, totalPages)
  const start = (clampedPage - 1) * ITEMS_PER_PAGE
  const end = Math.min(start + ITEMS_PER_PAGE, collectibles.length)
  const pageItems = collectibles.slice(start, end)

  const stats = getCollectibleStatsClient(userId)

  function handleSynced() {
    loadData()
  }

  if (!mounted) {
    return (
      <>
        <Banner title="Gallery" subtitle="Loading…" />
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-lg font-medium">Loading gallery…</p>
        </div>
      </>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="page-heading-actions">
          <span className="text-sm font-medium text-muted-foreground">
            {collectibles.length === 0
              ? "No collectibles yet"
              : `Showing ${start + 1}-${end} of ${collectibles.length}`}
          </span>
          <SyncButton localUserId={userId} onSynced={handleSynced} />
        </div>
      </div>

      {collectibles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <ImageOff className="size-48 text-muted-foreground" />
          <p className="mt-4 text-lg font-medium">No collectibles yet</p>
          <p className="text-sm text-muted-foreground">
            Start adding your first collectible.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-5 gap-3">
            {pageItems.map((collectible) => (
              <Link key={collectible.id} href={`/collection/item?id=${collectible.id}`}>
                <div className="gallery-card group cursor-pointer border-2 border-transparent hover:border-border transition-colors">
                  <div className="gallery-image">
                    {collectible.image ? (
                      <img
                        src={collectible.image}
                        alt={collectible.name}
                        className="size-full object-cover group-hover:scale-105 transition-transform duration-200"
                        loading="lazy"
                      />
                    ) : (
                      <div className="size-full aspect-square bg-muted flex items-center justify-center rounded-[8px]">
                        <ImageOff className="size-12 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="gallery-info mt-2">
                    <h3 className="gallery-name text-sm font-medium truncate group-hover:text-primary transition-colors">
                      {collectible.name}
                    </h3>
                    <p className="gallery-category text-xs text-muted-foreground truncate">
                      {collectible.category || "Uncategorized"}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <span className="text-sm font-medium">
              Page {clampedPage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Link href={`/collection/gallery?page=${clampedPage - 1}`}>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={clampedPage === 1}
                  onClick={(e) => {
                    e.preventDefault()
                    if (clampedPage > 1) setPage(clampedPage - 1)
                  }}
                >
                  Previous
                </Button>
              </Link>
              <Link href={`/collection/gallery?page=${clampedPage + 1}`}>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={clampedPage === totalPages || totalPages === 0}
                  onClick={(e) => {
                    e.preventDefault()
                    if (clampedPage < totalPages) setPage(clampedPage + 1)
                  }}
                >
                  Next
                </Button>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
