"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowUpRight,
  Car,
  ImageOff,
  Layers,
  Plus,
  ScanLine,
  Search,
} from "lucide-react"

import {
  listCollectiblesClient,
  type StoredCollectible,
} from "@/lib/collectibles-client"
import { localUserId } from "@/components/sync/SyncButton"
import { formatMoney } from "@/lib/format"

function addedDate(value: string) {
  if (!value) return "Recently added"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Recently added"
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date)
}

export function OverviewView() {
  const [collectibles, setCollectibles] = React.useState<StoredCollectible[]>([])
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    async function load() {
      const items = await listCollectiblesClient(localUserId())
      setCollectibles(items)
      setMounted(true)
    }
    load()
  }, [])

  const totalValue = collectibles.reduce(
    (sum, item) => sum + (Number(item.currentValue) || 0),
    0,
  )
  const valuedItems = collectibles.filter(
    (item) => Number(item.currentValue) > 0,
  ).length

  const categories = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of collectibles) {
      const category = item.category.trim() || "Uncategorized"
      counts.set(category, (counts.get(category) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [collectibles])

  const recentItems = React.useMemo(
    () =>
      [...collectibles]
        .sort((a, b) => {
          const aTime = new Date(a.createdAt || a.updatedAt || 0).getTime() || 0
          const bTime = new Date(b.createdAt || b.updatedAt || 0).getTime() || 0
          return bTime - aTime
        })
        .slice(0, 6),
    [collectibles],
  )

  const quickLinks = [
    {
      href: "/collection?action=add",
      label: "Add an item",
      description: "Create a new collectible record",
      icon: Plus,
    },
    {
      href: "/collection?action=scan",
      label: "Scan a barcode",
      description: "Find or assign an item by code",
      icon: ScanLine,
    },
    {
      href: "/collection?action=search",
      label: "Search for a car",
      description: "Look up diecast cars and prefill details",
      icon: Search,
    },
  ]

  if (!mounted) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-medium">Loading your overview…</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="stat-strip" aria-label="Collection summary">
        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="stat-strip-label">Total items</span>
            <Layers className="size-4 shrink-0" aria-hidden="true" />
          </div>
          <div className="stat-strip-value">{collectibles.length}</div>
          <p className="stat-strip-detail">Across your whole collection</p>
        </div>
        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="stat-strip-label">Estimated value</span>
            <Car className="size-4 shrink-0" aria-hidden="true" />
          </div>
          <div className="stat-strip-value">USD {formatMoney(totalValue)}</div>
          <p className="stat-strip-detail">
            Based on {valuedItems} valued {valuedItems === 1 ? "item" : "items"}
          </p>
        </div>
        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="stat-strip-label">Categories</span>
            <Layers className="size-4 shrink-0" aria-hidden="true" />
          </div>
          <div className="stat-strip-value">{categories.length}</div>
          <p className="stat-strip-detail">Different groups in your catalog</p>
        </div>
      </section>

      <section className="panel" aria-labelledby="quick-links-heading">
        <div className="panel-header">
          <div>
            <h2 id="quick-links-heading">Quick links</h2>
            <p>Jump straight into the most common collection tasks.</p>
          </div>
        </div>
        <div className="panel-body grid gap-3 md:grid-cols-3">
          {quickLinks.map((link) => {
            const Icon = link.icon
            return (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-center gap-4 border-2 border-border bg-card p-4 text-card-foreground shadow-[3px_3px_0_var(--theme-border)] transition-all hover:-translate-x-px hover:-translate-y-px hover:bg-primary hover:text-primary-foreground hover:shadow-[4px_4px_0_var(--theme-border)]"
              >
                <span className="flex size-11 shrink-0 items-center justify-center border-2 border-border bg-primary text-primary-foreground group-hover:bg-card group-hover:text-card-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-lg font-black uppercase leading-none">
                    {link.label}
                  </span>
                  <span className="mt-1 block text-xs font-semibold opacity-75">
                    {link.description}
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="panel" aria-labelledby="recent-heading">
        <div className="panel-header">
          <div>
            <h2 id="recent-heading">Recent additions</h2>
            <p>Your six newest collectibles.</p>
          </div>
          <Link
            href="/collection"
            className="inline-flex items-center gap-1 font-display text-sm font-black uppercase hover:text-primary hover:underline"
          >
            View all
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="panel-body">
          {recentItems.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <ImageOff className="size-10 text-muted-foreground" aria-hidden="true" />
              <p className="font-display font-black uppercase">No collectibles yet</p>
              <p className="text-sm text-muted-foreground">
                Add your first item and it will appear here.
              </p>
              <Link
                href="/collection?action=add"
                className="mt-2 inline-flex items-center gap-2 border-2 border-border bg-primary px-4 py-2 font-display text-sm font-black uppercase text-primary-foreground shadow-[3px_3px_0_var(--theme-border)]"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add an item
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              {recentItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/collection/item?id=${encodeURIComponent(item.id)}`}
                  className="group overflow-hidden border-2 border-border bg-card text-card-foreground shadow-[3px_3px_0_var(--theme-border)] transition-transform hover:-translate-y-1"
                >
                  <div className="flex aspect-square items-center justify-center overflow-hidden border-b-2 border-border bg-muted">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <ImageOff className="size-10 text-muted-foreground" aria-hidden="true" />
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="truncate font-display text-base font-black uppercase leading-tight group-hover:text-primary">
                      {item.name}
                    </h3>
                    <p className="mt-1 truncate text-xs font-semibold text-muted-foreground">
                      {item.category || "Uncategorized"}
                    </p>
                    <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                      Added {addedDate(item.createdAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="panel" aria-labelledby="categories-heading">
        <div className="panel-header">
          <div>
            <h2 id="categories-heading">Items by category</h2>
            <p>A count of every category in your collection.</p>
          </div>
        </div>
        <div className="panel-body">
          {categories.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Categories will appear after you add collectibles.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {categories.map((category) => (
                <div
                  key={category.name}
                  className="flex items-center justify-between gap-4 border-2 border-border bg-card px-4 py-3 text-card-foreground"
                >
                  <span className="min-w-0 truncate font-display text-base font-black uppercase">
                    {category.name}
                  </span>
                  <span className="shrink-0 border-2 border-border bg-primary px-3 py-1 font-display text-lg font-black leading-none text-primary-foreground">
                    {category.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
