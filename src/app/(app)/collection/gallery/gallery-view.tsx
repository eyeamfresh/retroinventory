"use client"

import * as React from "react"
import Link from "next/link"
import { ImageOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { Collectible } from "@/lib/types"

export function GalleryView({
  collectibles,
  page,
  totalPages,
  totalItems,
}: {
  collectibles: Collectible[]
  page: number
  totalPages: number
  totalItems: number
}) {
  const start = (page - 1) * 100 + 1
  const end = Math.min(page * 100, totalItems)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="page-heading-actions">
          <span className="text-sm font-medium text-muted-foreground">
            {collectibles.length === 0
              ? "No collectibles yet"
              : `Showing ${start}-${end} of ${totalItems}`}
          </span>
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
            {collectibles.map((collectible) => (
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
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Link href={`/collection/gallery?page=${page - 1}`}>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1}
                >
                  Previous
                </Button>
              </Link>
              <Link href={`/collection/gallery?page=${page + 1}`}>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === totalPages || totalPages === 0}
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
