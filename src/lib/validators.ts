import { z } from "zod"

export const inviteSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Enter a valid email").max(200),
  role: z.enum(["admin", "member"]),
})

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
})

export const completeVerificationSchema = z.object({
  token: z.string().trim().min(1, "This invite link is invalid."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200),
})

export type InviteInput = z.infer<typeof inviteSchema>

const finiteMoney = z
  .number()
  .min(0, "Value cannot be negative")
  .max(1_000_000_000, "Value is too large")

export const collectibleConditionEnum = z.enum([
  "Mint",
  "Near Mint",
  "Excellent",
  "Good",
  "Fair",
  "Poor",
])

export const collectibleSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(300),
  category: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(2000).optional().default(""),
  image: z.string().nullable().optional().default(null),
  quantity: z.number().int().min(0, "Quantity cannot be negative").max(1_000_000_000).default(1),
  // Free text so an imported sheet can keep a grade the picker does not list.
  condition: z.string().trim().max(40).optional().default("Mint"),
  acquiredAt: z.string().trim().max(10).optional().default(""),
  purchasePrice: finiteMoney.nullable().optional().default(null),
  currentValue: finiteMoney.nullable().optional().default(null),
  currency: z.string().trim().max(10).optional().default("USD"),
  storageLocation: z.string().trim().max(120).optional().default(""),
  favorite: z.boolean().optional().default(false),
  barcode: z.string().trim().max(100).optional().default(""),
  notes: z.string().trim().max(4000).optional().default(""),
})

export type CollectibleFormInput = z.infer<typeof collectibleSchema>
