/**
 * Number formatting for the inventory UI.
 *
 * Commas are NEVER used as thousands separators anywhere in the app —
 * in this workspace a comma always means a decimal point (1,234 = 1.234).
 */

const plainNumberFormat = new Intl.NumberFormat("en-US", {
  useGrouping: false,
  maximumFractionDigits: 3,
})

const plainMoneyFormat = new Intl.NumberFormat("en-US", {
  useGrouping: false,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatQuantity(value: number): string {
  return plainNumberFormat.format(value)
}

export function formatMoney(value: number): string {
  return plainMoneyFormat.format(value)
}
