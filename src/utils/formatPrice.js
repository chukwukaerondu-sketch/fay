export function formatPrice(amount) {
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return '₦0'
  return `₦${numeric.toLocaleString('en-NG', {
    maximumFractionDigits: 0,
  })}`
}