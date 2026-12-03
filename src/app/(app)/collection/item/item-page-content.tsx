"use client"

import * as React from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { formatMoney } from "@/lib/format"
import { Banner } from "@/components/banner"
import { Button } from "@/components/ui/button"
import { getCollectibleByIdClient } from "@/lib/collectibles-client"
import { localUserId } from "@/components/sync/SyncButton"

export type CollectibleClientType = {
  id: string
  name: string
  category: string
  image: string | null
  description: string
  quantity: number
  condition: string
  acquiredAt: string | null
  purchasePrice: number | null
  currentValue: number | null
  currency: string
  storageLocation: string
  favorite: boolean
  barcode: string | null
  notes: string
  createdAt: string
  updatedAt: string
}

export default function ItemPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const id = searchParams.get("id")
  const [collectible, setCollectible] = React.useState<CollectibleClientType | null>(
    null
  )
  const [notFound, setNotFound] = React.useState(false)
  const [mounted, setMounted] = React.useState(false)
  const userId = localUserId()

  const loadItem = React.useCallback(async () => {
    if (!id) {
      setNotFound(true)
      return
    }
    const item = await getCollectibleByIdClient(userId, id)
    if (!item) {
      setNotFound(true)
      return
    }
    setCollectible(item)
  }, [id, userId])

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Client-mount guard avoids a hydration mismatch for localStorage data.
    setMounted(true)
    void loadItem()
  }, [loadItem])

  function handleBack() {
    // Return to the page that opened this item (usually the gallery). When the
    // item was opened directly, fall back to the gallery grid.
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back()
    } else {
      router.push("/collection/gallery")
    }
  }

  const backButton = (
    <div className="mx-auto flex w-full max-w-6xl items-center px-4 pt-3 sm:px-6 lg:px-8">
      <Button type="button" variant="outline" size="sm" onClick={handleBack}>
        <ArrowLeft data-icon="inline-start" />
        Back
      </Button>
    </div>
  )

  if (!mounted) {
    return (
      <>
        {backButton}
        <Banner title="Collectible" subtitle="Loading…" />
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-lg font-medium">Loading item…</p>
        </div>
      </>
    )
  }

  if (notFound || !collectible) {
    return (
      <>
        {backButton}
        <Banner title="Not Found" subtitle="This collectible does not exist." />
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Link
            href="/collection/gallery"
            className="border-[3px] border-border bg-primary text-primary-foreground font-black uppercase tracking-[0.1em] shadow-[4px_4px_0_#ff00ff] hover:bg-secondary hover:text-secondary-foreground active:shadow-none active:translate-[2px_2px] transition-all px-8 py-3"
          >
            Back to Gallery
          </Link>
        </div>
      </>
    )
  }

  return (
    <>
      {backButton}
      <Banner
        title={collectible.name}
        subtitle={`${collectible.category || "Uncategorized"} · Item #${collectible.id.slice(0, 8)}`}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:gap-8 items-start">
          <section className="flex-1 flex flex-col items-center justify-center lg:w-1/2 p-4">
            <div className="relative w-full max-w-md aspect-square border-4 border-border shadow-[10px_10px_0_#ff00ff] bg-card overflow-hidden rounded-[8px]">
              {collectible.image ? (
                <img
                  src={collectible.image}
                  alt={collectible.name}
                  className="size-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              ) : (
                <div className="size-full aspect-square bg-muted flex items-center justify-center text-muted-foreground">
                  <span className="text-4xl">📦</span>
                </div>
              )}
            </div>
          </section>

          <section className="flex-1 lg:w-1/2 flex flex-col gap-3 p-4 border-l border-border lg:border-l">
            <table className="w-full text-left border-collapse">
              <tbody className="divide-y divide-border">
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider w-1/3">
                    Name
                  </td>
                  <td className="py-2 text-foreground font-bold">
                    {collectible.name}
                  </td>
                </tr>
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Category
                  </td>
                  <td className="py-2 text-foreground font-bold">
                    {collectible.category || "Uncategorized"}
                  </td>
                </tr>
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Condition
                  </td>
                  <td className="py-2 text-foreground font-bold">
                    {collectible.condition || "Uncategorized"}
                  </td>
                </tr>
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Quantity
                  </td>
                  <td className="py-2 text-foreground font-bold">
                    {collectible.quantity}
                  </td>
                </tr>
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Current Value
                  </td>
                  <td className="py-2 text-foreground font-bold">
                    {collectible.currentValue !== null
                      ? `${collectible.currency || "USD"} ${formatMoney(collectible.currentValue)}`
                      : "—"}
                  </td>
                </tr>
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Purchase Price
                  </td>
                  <td className="py-2 text-foreground font-bold">
                    {collectible.purchasePrice !== null
                      ? `${collectible.currency || "USD"} ${formatMoney(collectible.purchasePrice)}`
                      : "—"}
                  </td>
                </tr>
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Storage Location
                  </td>
                  <td className="py-2 text-foreground font-bold">
                    {collectible.storageLocation || "—"}
                  </td>
                </tr>
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Barcode
                  </td>
                  <td className="py-2 text-foreground font-bold">
                    {collectible.barcode || "—"}
                  </td>
                </tr>
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Acquired
                  </td>
                  <td className="py-2 text-foreground font-bold">
                    {collectible.acquiredAt ? collectible.acquiredAt.slice(0, 10) : "—"}
                  </td>
                </tr>
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Favorite
                  </td>
                  <td className="py-2 text-foreground font-bold">
                    {collectible.favorite ? "Yes" : "No"}
                  </td>
                </tr>
                {collectible.description && (
                  <tr className="group">
                    <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                      Description
                    </td>
                    <td className="py-2 text-foreground">
                      {collectible.description}
                    </td>
                  </tr>
                )}
                {collectible.notes && (
                  <tr className="group">
                    <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                      Notes
                    </td>
                    <td className="py-2 text-foreground">
                      {collectible.notes}
                    </td>
                  </tr>
                )}
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Created
                  </td>
                  <td className="py-2 text-foreground font-bold text-xs">
                    {collectible.createdAt ? collectible.createdAt.slice(0, 10) : "—"}
                  </td>
                </tr>
                <tr className="group">
                  <td className="py-2 font-black text-muted-foreground uppercase text-sm tracking-wider">
                    Updated
                  </td>
                  <td className="py-2 text-foreground font-bold text-xs">
                    {collectible.updatedAt ? collectible.updatedAt.slice(0, 10) : "—"}
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="mt-6 flex gap-2">
              <Link
                href="/collection/gallery"
                className="flex-1 border-[3px] border-border bg-primary text-primary-foreground font-black uppercase tracking-[0.1em] shadow-[4px_4px_0_#ff00ff] hover:bg-secondary hover:text-secondary-foreground active:shadow-none active:translate-[2px_2px] transition-all text-center px-6 py-3"
              >
                Back to Gallery
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
