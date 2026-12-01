"use client"

import * as React from "react"
import { Suspense } from "react"
import ItemPageContent from "./item-page-content"

export default function ItemPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-medium">Loading item…</p>
      </div>
    }>
      <ItemPageContent />
    </Suspense>
  )
}
