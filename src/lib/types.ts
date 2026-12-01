export type UserRole = "admin" | "member"

export type User = {
  id: string
  name: string
  email: string
  role: UserRole
  /** Small data-URL avatar (client-resized before upload). */
  avatar: string | null
  createdAt: string
  updatedAt: string
}

export type CollectibleCondition =
  | "Mint"
  | "Near Mint"
  | "Excellent"
  | "Good"
  | "Fair"
  | "Poor"

export type Collectible = {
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
