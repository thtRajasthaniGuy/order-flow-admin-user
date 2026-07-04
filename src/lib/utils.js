export function timeAgo(date) {
  if (!date) return '—'
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) return '—'
  const diff = Math.floor((Date.now() - d) / 1000)
  if (diff < 60) return 'Just now'
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago'
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago'
  if (diff < 172800) return 'Yesterday'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function fmt(n) {
  return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

export function sanitize(str) {
  return String(str || '').replace(/<[^>]*>/g, '').trim().substring(0, 2000)
}

export const STATUS_LABELS = {
  new: 'New',
  confirmed: 'Confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const STATUS_COLORS = {
  new: 'bg-blue-500/10 text-blue-400',
  confirmed: 'bg-teal-500/10 text-teal-400',
  packed: 'bg-purple-500/10 text-purple-400',
  shipped: 'bg-orange-500/10 text-orange-400',
  out_for_delivery: 'bg-yellow-500/10 text-yellow-400',
  delivered: 'bg-green-500/10 text-green-400',
  cancelled: 'bg-red-500/10 text-red-400',
}

export function downloadCSV(csv, filename = 'orders.csv') {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

export const BG_GRADIENTS = [
  'linear-gradient(135deg,#7C3AED,#4F46E5)',
  'linear-gradient(135deg,#DB2777,#9333EA)',
  'linear-gradient(135deg,#0891B2,#0D9488)',
  'linear-gradient(135deg,#16A34A,#0D9488)',
  'linear-gradient(135deg,#111827,#1F2937)',
  'linear-gradient(135deg,#374151,#1F2937)',
  'linear-gradient(135deg,#1E3A5F,#0F2B4A)',
  'linear-gradient(135deg,#B91C1C,#C2410C)',
]
