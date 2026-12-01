"use client"

import * as React from "react"
import { formatMoney } from "@/lib/format"
import {
  listCollectiblesClient,
  getCollectibleStatsClient,
  type StoredCollectible,
} from "@/lib/collectibles-client"
import { SyncButton, localUserId } from "@/components/sync/SyncButton"
import { CollectionView } from "./collection-view"
import { Banner } from "@/components/banner"

export default function CollectionPage() {
  const [collectibles, setCollectibles] = React.useState<StoredCollectible[]>(
    [],
  )
  const [stats, setStats] = React.useState<{
    count: number
    totalValue: number
    categories: number
  }>({ count: 0, totalValue: 0, categories: 0 })
  const [mounted, setMounted] = React.useState(false)
  const userId = localUserId()

  React.useEffect(() => {
    setMounted(true)
    loadData()
  }, [])

  async function loadData() {
    const items = await listCollectiblesClient(userId)
    setCollectibles(items)
    const s = await getCollectibleStatsClient(userId)
    setStats(s)
  }

  const subtitle =
    stats.totalValue > 0
      ? `${stats.count} collectibles · ${formatMoney(stats.totalValue)} total value`
      : `${stats.count} collectibles`

  function handleSynced() {
    loadData()
  }

  if (!mounted) {
    return (
      <>
        <Banner title="Collection" subtitle="Loading…" />
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-lg font-medium">Loading collection…</p>
        </div>
      </>
    )
  }

  return (
    <>
      <div className="flex items-end gap-4 mb-2">
        <Banner title="Collection" subtitle={subtitle} />
        <SyncButton localUserId={userId} onSynced={handleSynced} />
      </div>
      <CollectionView
        collectibles={collectibles}
        onRefresh={loadData}
        userId={userId}
        onSynced={handleSynced}
      />
    </>
  )
}
