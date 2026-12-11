import { useMemo, useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Search,
  Filter,
  Download,
  Eye,
  X,
  ChevronDown,
  CalendarDays,
  ShoppingBag,
  Clock3,
  CheckCircle2,
  Truck,
  XCircle,
  Phone,
  MapPin,
  Package,
  RotateCcw,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAdminAuth } from '../context/AdminAuthContext'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'

const STATUS_LABELS = {
  pending: 'Pending',
  processing: 'Processing',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

const STATUS_STYLES = {
  Pending: 'border-amber-200 bg-amber-50/80 text-amber-800',
  Processing: 'border-[#DECAA7] bg-[#F6EFE2] text-[#8B6B3B]',
  Completed: 'border-emerald-200 bg-emerald-50/80 text-emerald-800',
  Cancelled: 'border-red-200 bg-red-50/80 text-red-700',
}

const STATUS_ICONS = {
  Pending: Clock3,
  Processing: Truck,
  Completed: CheckCircle2,
  Cancelled: XCircle,
}

const currency = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)

function normalizeOrder(raw) {
  const rawStatus = String(raw?.status || 'pending').toLowerCase()
  const status = STATUS_LABELS[rawStatus] || 'Pending'
  const createdAt = raw?.createdAt ? new Date(raw.createdAt) : null
  const validDate = createdAt && !Number.isNaN(createdAt.getTime())

  const itemsList = Array.isArray(raw?.items) ? raw.items : []
  const primaryItem = itemsList[0]
  const totalQty = itemsList.reduce(
    (sum, item) => sum + (Number(item?.quantity) || 1),
    0
  )
  const productSummary =
    itemsList.length > 1
      ? `${itemsList.map((i) => `${i.name} ×${i.quantity || 1}`).join(', ')}`
      : primaryItem
      ? `${primaryItem.name}${primaryItem.size ? ` (${primaryItem.size})` : ''}`
      : 'Fragrance Order'

  return {
    id: raw?.id,
    orderNumber: String(raw?.number || raw?.id || ''),
    customer: raw?.customerName || 'Guest Customer',
    email: raw?.email || '',
    phone: raw?.phone || '—',
    product: productSummary,
    items: itemsList,
    quantity: totalQty || 1,
    amount: Number(raw?.total) || 0,
    date: validDate
      ? createdAt.toISOString().slice(0, 10)
      : raw?.date || '—',
    time: validDate
      ? createdAt.toLocaleTimeString('en-NG', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : raw?.time || '',
    rawStatus,
    status,
    payment: raw?.payment || 'WhatsApp Order',
    address: raw?.address || '—',
    notes: raw?.note || raw?.notes || '',
  }
}

function OrderStatus({ status }) {
  const Icon = STATUS_ICONS[status] || Clock3

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium ${
        STATUS_STYLES[status] || STATUS_STYLES.Pending
      }`}
    >
      <Icon size={11} strokeWidth={1.8} />
      <span>{status}</span>
    </span>
  )
}

function AdminOrder() {
  const prefersReducedMotion = useReducedMotion()
  const { admin } = useAdminAuth()

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [isDoneHovered, setIsDoneHovered] = useState(false)

  const getToken = useCallback(() => {
    if (admin?.token) return admin.token
    try {
      const raw = sessionStorage.getItem('fay_admin_session')
      return raw ? JSON.parse(raw)?.token || null : null
    } catch {
      return null
    }
  }, [admin?.token])

  const loadOrders = useCallback(async () => {
    setLoading(true)
    const token = getToken()
    try {
      const res = await fetch(`${API_BASE}/orders`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(
          json?.message || json?.data?.message || 'Unable to load orders.'
        )
      }

      const list = Array.isArray(json?.data?.orders)
        ? json.data.orders.map(normalizeOrder)
        : []
      setOrders(list)
    } catch (err) {
      toast.error(err.message || 'Failed to fetch orders.')
    } finally {
      setLoading(false)
    }
  }, [getToken])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  useEffect(() => {
    if (!selectedOrder) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedOrder(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedOrder])

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase()

    return orders.filter((order) => {
      const matchesSearch =
        !q ||
        String(order.orderNumber).toLowerCase().includes(q) ||
        String(order.id).toLowerCase().includes(q) ||
        order.customer.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q) ||
        order.product.toLowerCase().includes(q) ||
        order.address.toLowerCase().includes(q)

      const matchesFilter = filter === 'All' || order.status === filter

      return matchesSearch && matchesFilter
    })
  }, [orders, search, filter])

  const filteredTotal = useMemo(
    () => filteredOrders.reduce((sum, order) => sum + order.amount, 0),
    [filteredOrders]
  )

  const updateStatus = async (order, nextLabelStatus) => {
    const nextSlug = nextLabelStatus.toLowerCase()
    if (!nextSlug || nextSlug === order.rawStatus) return

    setUpdatingId(order.id)
    const token = getToken()
    const wasPending = order.rawStatus === 'pending'

    try {
      const res = await fetch(`${API_BASE}/orders/${order.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: nextSlug }),
      })

      const json = await res.json().catch(() => null)
      if (!res.ok || json?.success === false) {
        throw new Error(
          json?.message || json?.data?.message || 'Unable to update order.'
        )
      }

      const updated = normalizeOrder(json?.data?.order || {
        ...order,
        status: nextSlug,
      })

      setOrders((previous) =>
        previous.map((item) => (item.id === order.id ? updated : item))
      )
      setSelectedOrder((previous) =>
        previous?.id === order.id ? updated : previous
      )

      if (wasPending && nextSlug === 'processing') {
        toast.success(
          'Order moved to Processing — customer record & spend updated.'
        )
      } else {
        toast.success(`Order #${updated.orderNumber} marked as ${updated.status}.`)
      }
    } catch (err) {
      toast.error(err.message || 'Could not update order status.')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleExportCsv = () => {
    const headers = [
      'Order ID',
      'Customer',
      'Phone',
      'Address',
      'Product',
      'Quantity',
      'Amount (NGN)',
      'Date',
      'Status',
    ]
    const rows = filteredOrders.map((order) => [
      order.orderNumber || order.id,
      order.customer,
      order.phone,
      order.address,
      order.product,
      order.quantity,
      order.amount,
      order.date,
      order.status,
    ])

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'fays-parfique-orders.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const stats = [
    {
      label: 'Total Orders',
      filterKey: 'All',
      value: loading ? '—' : orders.length,
      icon: ShoppingBag,
      color: 'text-[#9A7A48]',
      bg: 'bg-[#F4EFE4] border-[#E6DEC9]',
    },
    {
      label: 'Pending',
      filterKey: 'Pending',
      value: loading ? '—' : orders.filter((o) => o.status === 'Pending').length,
      icon: Clock3,
      color: 'text-amber-700',
      bg: 'bg-amber-50 border-amber-200/70',
    },
    {
      label: 'Processing',
      filterKey: 'Processing',
      value: loading
        ? '—'
        : orders.filter((o) => o.status === 'Processing').length,
      icon: Truck,
      color: 'text-[#8B6B3B]',
      bg: 'bg-[#F6EFE2] border-[#DECAA7]',
    },
    {
      label: 'Completed',
      filterKey: 'Completed',
      value: loading
        ? '—'
        : orders.filter((o) => o.status === 'Completed').length,
      icon: CheckCircle2,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50 border-emerald-200/70',
    },
  ]

  return (
    <div className="space-y-6 overflow-x-clip bg-[#F8F6F1] p-3.5 pb-14 font-sans text-[#171512] antialiased sm:space-y-7 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFD1] pb-5 sm:flex-row sm:items-end sm:pb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-px w-5 bg-[#B18B50]" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
              Store Management
            </p>
          </div>
          <h2 className="mt-1.5 font-serif text-2xl font-normal tracking-[-0.015em] text-[#171512] sm:text-[32px]">
            Orders<span className="italic text-[#B18B50]">.</span>
          </h2>
          <p className="mt-1.5 text-[12px] text-[#6E665B] sm:text-[12.5px]">
            Track, filter, and fulfil fragrance orders. Moving Pending to Processing logs customer orders & spend.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-sm border border-[#DDD4C6] bg-[#FCFBF8] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#4B4339] transition-colors hover:border-[#B18B50] hover:text-[#171512] sm:min-h-[40px] sm:w-auto"
        >
          <Download size={13} strokeWidth={1.8} />
          <span>Export Orders</span>
        </button>
      </div>

      {/* Interactive Status Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon
          const isSelected = filter === stat.filterKey

          return (
            <motion.button
              key={stat.label}
              type="button"
              onClick={() => setFilter(stat.filterKey)}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className={`min-w-0 rounded-sm border p-3.5 text-left transition-colors sm:p-5 ${
                isSelected
                  ? 'border-[#B18B50] bg-[#FCFBF8] ring-1 ring-[#B18B50]/40'
                  : 'border-[#E6DFD1] bg-[#FCFBF8] hover:border-[#C9B38C]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <p className="truncate text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#7A7165] sm:text-[10.5px] sm:tracking-[0.14em]">
                  {stat.label}
                </p>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border ${stat.bg} ${stat.color}`}
                >
                  <Icon size={15} strokeWidth={1.75} />
                </div>
              </div>

              <p className="mt-3 font-serif text-xl font-normal tabular-nums text-[#171512] sm:text-2xl">
                {stat.value}
              </p>
            </motion.button>
          )
        })}
      </div>

      {/* Orders Card */}
      <div className="rounded-sm border border-[#E6DFD1] bg-[#FCFBF8]">
        {/* Toolbar */}
        <div className="flex flex-col gap-3.5 border-b border-[#EAE4DA] p-4 sm:gap-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-serif text-lg font-normal text-[#171512] sm:text-xl">
              All Orders
            </h3>
            <p className="mt-0.5 text-[11px] tabular-nums text-[#6E665B]">
              {loading
                ? 'Loading orders...'
                : `${filteredOrders.length} order(s) matched · `}
              {!loading && (
                <span className="font-semibold text-[#171512]">
                  {currency(filteredTotal)}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8375]"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, customer, scent..."
                aria-label="Search orders"
                className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] pl-9 pr-3 text-base text-[#171512] placeholder-[#9C907E] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:h-10 sm:w-[230px] sm:text-[11.5px]"
              />
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Filter
                  size={13}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9A7A48]"
                />
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  aria-label="Filter orders by status"
                  className="h-11 w-full appearance-none rounded-sm border border-[#E2DACB] bg-[#F8F6F1] pl-8.5 pr-8 text-base font-medium text-[#4B4339] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:h-10 sm:w-[155px] sm:text-[11.5px]"
                >
                  <option value="All">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="Processing">Processing</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <ChevronDown
                  size={13}
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8375]"
                />
              </div>

              {(search || filter !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setFilter('All')
                  }}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E665B] transition-colors hover:border-[#B18B50] hover:text-[#171512] sm:h-10"
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Stacked Card List (< md) */}
        <div className="divide-y divide-[#EAE4DA] md:hidden">
          {loading ? (
            <div className="px-4 py-14 text-center text-[12px] text-[#6E665B]">
              Loading orders...
            </div>
          ) : filteredOrders.length > 0 ? (
            filteredOrders.map((order) => (
              <div key={order.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-semibold tabular-nums text-[#9A7A48]">
                      #{order.orderNumber || order.id}
                    </p>
                    <p className="mt-0.5 truncate text-[13px] font-medium text-[#171512]">
                      {order.customer}
                    </p>
                    <p className="truncate text-[10.5px] text-[#8E8375]">
                      {order.phone} · {order.address}
                    </p>
                  </div>

                  <OrderStatus status={order.status} />
                </div>

                <div className="flex items-baseline justify-between gap-3 rounded-sm border border-[#EFEAE0] bg-[#F8F6F1] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] text-[#4B4339]">
                      {order.product}
                      {order.quantity > 1 && ` × ${order.quantity}`}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#8E8375]">
                      {order.date}
                      {order.time ? ` · ${order.time}` : ''}
                    </p>
                  </div>

                  <p className="shrink-0 text-[12.5px] font-semibold tabular-nums text-[#171512]">
                    {currency(order.amount)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrder(order)}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-sm border border-[#DDD4C6] bg-[#FCFBF8] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#171512] transition-colors hover:border-[#B18B50]"
                >
                  <Eye size={13} className="text-[#9A7A48]" />
                  <span>View Order Details</span>
                </button>
              </div>
            ))
          ) : (
            <div className="px-4 py-14 text-center">
              <ShoppingBag size={26} className="mx-auto text-[#C8B99F]" />
              <p className="mt-3 font-serif text-lg text-[#171512]">
                No orders found
              </p>
              <p className="mt-1 text-[11.5px] text-[#6E665B]">
                Try adjusting your search query or status filter.
              </p>
            </div>
          )}
        </div>

        {/* Desktop Table (md and up) */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[850px] text-left">
            <thead>
              <tr className="border-b border-[#EFEAE0] bg-[#F8F6F1]">
                {[
                  'Order ID',
                  'Customer',
                  'Fragrance',
                  'Amount',
                  'Order Date',
                  'Status',
                  'Action',
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-5 py-3.5 text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#8E8375]"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-16 text-center text-[12px] text-[#6E665B]"
                  >
                    Loading orders...
                  </td>
                </tr>
              ) : filteredOrders.length > 0 ? (
                filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-[#F2EDE4] transition-colors hover:bg-[#FAF8F3] last:border-0"
                  >
                    <td className="px-5 py-4 text-[11.5px] font-semibold tabular-nums text-[#9A7A48]">
                      #{order.orderNumber || order.id}
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-[12px] font-medium text-[#171512]">
                        {order.customer}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[#8E8375]">
                        {order.phone}
                      </p>
                    </td>

                    <td className="max-w-[210px] truncate px-5 py-4 text-[12px] text-[#5C5347]">
                      {order.product}
                      {order.quantity > 1 && ` × ${order.quantity}`}
                    </td>

                    <td className="px-5 py-4 text-[12px] font-semibold tabular-nums text-[#171512]">
                      {currency(order.amount)}
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-[11px] text-[#5C5347]">{order.date}</p>
                      {order.time && (
                        <p className="mt-0.5 text-[10px] text-[#8E8375]">
                          {order.time}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <OrderStatus status={order.status} />
                    </td>

                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-sm px-2 py-1 text-[10.5px] font-semibold text-[#9A7A48] transition-colors hover:bg-[#F3EFE6] hover:text-[#171512]"
                      >
                        <Eye size={14} />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-5 py-16 text-center">
                    <ShoppingBag
                      size={26}
                      className="mx-auto text-[#C8B99F]"
                    />
                    <p className="mt-3 font-serif text-lg text-[#171512]">
                      No orders found
                    </p>
                    <p className="mt-1 text-[11.5px] text-[#6E665B]">
                      Try adjusting your search query or status filter.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#EAE4DA] bg-[#FBF9F5] px-4 py-3.5 sm:px-5">
          <p className="text-[10.5px] tabular-nums text-[#8E8375]">
            Showing {filteredOrders.length} of {orders.length} orders
          </p>
        </div>
      </div>

      {/* Order Details Slide-Over Drawer */}
      <AnimatePresence>
        {selectedOrder && (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
              onClick={() => setSelectedOrder(null)}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
              aria-label="Close order details"
            />

            <motion.aside
              initial={prefersReducedMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '100%' }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', damping: 30, stiffness: 260 }
              }
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[460px] flex-col border-l border-[#E6DFD1] bg-[#FCFBF8] text-[#171512] shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[#EAE4DA] bg-[#FFFEFC] px-5 py-4 sm:px-6 sm:py-5">
                <div className="min-w-0">
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    Order Details
                  </p>
                  <h3 className="mt-1 truncate font-serif text-xl font-normal tabular-nums text-[#171512]">
                    #{selectedOrder.orderNumber || selectedOrder.id}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#E6DFD1] text-[#6E665B] transition-colors hover:border-[#B18B50] hover:text-[#171512] sm:h-9 sm:w-9"
                  aria-label="Close drawer"
                >
                  <X size={17} />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:space-y-5 sm:p-6">
                <div className="flex items-center justify-between rounded-sm border border-[#EAE4DA] bg-[#F8F6F1] px-4 py-3">
                  <span className="text-[11.5px] text-[#6E665B]">
                    Current status
                  </span>
                  <OrderStatus status={selectedOrder.status} />
                </div>

                {/* Customer */}
                <section className="rounded-sm border border-[#EAE4DA] bg-[#FFFEFC] p-4">
                  <h4 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                    Customer Information
                  </h4>

                  <p className="text-[13px] font-semibold text-[#171512]">
                    {selectedOrder.customer}
                  </p>

                  {selectedOrder.email && (
                    <p className="mt-1.5 break-all text-[11.5px] text-[#6E665B]">
                      {selectedOrder.email}
                    </p>
                  )}

                  <p className="mt-2 flex items-center gap-2 text-[11.5px] text-[#5C5347]">
                    <Phone size={13} className="shrink-0 text-[#9A7A48]" />
                    <span>{selectedOrder.phone}</span>
                  </p>

                  <p className="mt-2 flex items-center gap-2 text-[11.5px] text-[#5C5347]">
                    <MapPin size={13} className="shrink-0 text-[#9A7A48]" />
                    <span>{selectedOrder.address}</span>
                  </p>
                </section>

                {/* Product Summary */}
                <section className="rounded-sm border border-[#EAE4DA] bg-[#FFFEFC] p-4">
                  <h4 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                    Order Summary
                  </h4>

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#E6DEC9] bg-[#F4EFE4] text-[#9A7A48]">
                        <Package size={18} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold text-[#171512]">
                          {selectedOrder.product}
                        </p>
                        <p className="mt-1 text-[11px] text-[#6E665B]">
                          Quantity: {selectedOrder.quantity}
                        </p>
                      </div>
                    </div>

                    <p className="shrink-0 text-[12.5px] font-semibold tabular-nums text-[#171512]">
                      {currency(selectedOrder.amount)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between border-t border-[#EFEAE0] pt-3.5">
                    <span className="text-[11.5px] text-[#6E665B]">Total</span>
                    <span className="font-serif text-xl font-normal tabular-nums text-[#9A7A48]">
                      {currency(selectedOrder.amount)}
                    </span>
                  </div>
                </section>

                {/* Payment */}
                <section className="rounded-sm border border-[#EAE4DA] bg-[#FFFEFC] p-4">
                  <h4 className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                    Payment Information
                  </h4>

                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-[#6E665B]">Payment method</span>
                    <span className="font-medium text-[#171512]">
                      {selectedOrder.payment}
                    </span>
                  </div>
                </section>

                {/* Notes */}
                {selectedOrder.notes && (
                  <section className="rounded-sm border border-[#EAE4DA] bg-[#FFFEFC] p-4">
                    <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                      Order Notes
                    </h4>
                    <p className="text-[11.5px] leading-relaxed text-[#5C5347]">
                      {selectedOrder.notes}
                    </p>
                  </section>
                )}

                {/* Timestamp */}
                <div className="flex items-center gap-2 text-[11px] text-[#8E8375]">
                  <CalendarDays size={13} className="shrink-0 text-[#9A7A48]" />
                  <span>
                    Ordered on {selectedOrder.date}
                    {selectedOrder.time ? ` at ${selectedOrder.time}` : ''}
                  </span>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="space-y-3 border-t border-[#EAE4DA] bg-[#FFFEFC] p-4 sm:p-5">
                <label
                  htmlFor="drawer-order-status"
                  className="block text-[10px] font-semibold uppercase tracking-[0.15em] text-[#6E665B]"
                >
                  Update Order Status
                </label>

                <select
                  id="drawer-order-status"
                  disabled={updatingId === selectedOrder.id}
                  value={selectedOrder.status}
                  onChange={(e) =>
                    updateStatus(selectedOrder, e.target.value)
                  }
                  className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3 text-base font-medium text-[#171512] outline-none transition-colors focus:border-[#B18B50] disabled:opacity-50 sm:text-[11.5px]"
                >
                  <option value="Pending">Pending</option>
                  <option value="Processing">Processing</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>

                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  onMouseEnter={() => setIsDoneHovered(true)}
                  onMouseLeave={() => setIsDoneHovered(false)}
                  onFocus={() => setIsDoneHovered(true)}
                  onBlur={() => setIsDoneHovered(false)}
                  style={{
                    backgroundColor: isDoneHovered ? '#B18B50' : '#171512',
                    color: isDoneHovered ? '#171512' : '#E8D5B2',
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-sm text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 sm:h-11"
                >
                  <span style={{ color: isDoneHovered ? '#171512' : '#E8D5B2' }}>
                    Done
                  </span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

export default AdminOrder