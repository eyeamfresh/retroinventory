"use client"

import { Banner } from "@/components/banner"
import { OverviewView } from "./overview-view"

export default function OverviewPage() {
  return (
    <>
      <Banner
        title="Collection overview"
        subtitle="Your collection at a glance — value, categories, recent additions, and quick actions."
      />
      <OverviewView />
    </>
  )
}
