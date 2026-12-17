import { useState, useMemo, useEffect, useCallback, useRef, Fragment } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Wallet,
  Users,
  Package,
  ArrowUpRight,
  ArrowRight,
  Clock3,
  CheckCircle2,
  Truck,
  XCircle,
  Plus,
  Download,
  Eye,
  Sparkles,
} from 'lucide-react'
import { useAdminAuth } from '../context/AdminAuthContext'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'

const STAT_ICONS = {
  revenue: Wallet,
  orders: ShoppingBag,
  customers: Users,
  catalog: Package,
}

const PERIODS = ['Week', 'Month', 'Year']

const emptyDashboard = (period) => ({
  stats: [],
  chart: {
    period,
    headline: '₦0',
    note: `Paid revenue for the current ${period}`,
    maxLabel: '₦0',
    points: [],
  },
  totalOrdersCount: 0,
  orderBreakdown: [],
  recentOrders: [],
  topProducts: [],
})

const asList = (value) => (Array.isArray(value) ? value : [])

// Fill in anything the API leaves out so the page never crashes on render.
const normalizeDashboard = (data, period) => {
  const empty = emptyDashboard(period)
  return {
    stats: asList(data.stats),
    chart: {
      ...empty.chart,
      ...data.chart,
      points: asList(data.chart?.points),
    },
    totalOrdersCount: Number(data.totalOrdersCount) || 0,
    orderBreakdown: asList(data.orderBreakdown),
    recentOrders: asList(data.recentOrders),
    topProducts: asList(data.topProducts),
  }
}

// Stops spreadsheet apps from running customer-supplied text as a formula.
const toCsvCell = (value) => {
  const text = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

function StatusBadge({ status }) {
  const styles = {
    Completed: 'border-emerald-200 bg-emerald-50/80 text-emerald-800',
    Processing: 'border-[#DECAA7] bg-[#F6EFE2] text-[#8B6B3B]',
    Pending: 'border-amber-200 bg-amber-50/80 text-amber-800',
    Cancelled: 'border-red-200 bg-red-50/80 text-red-700',
  }

  const icons = {
    Completed: CheckCircle2,
    Processing: Truck,
    Pending: Clock3,
    Cancelled: XCircle,
  }

  const Icon = icons[status] || Clock3

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium ${
        styles[status] || styles.Pending
      }`}
    >
      <Icon size={11} strokeWidth={1.8} />
      <span>{status}</span>
    </span>
  )
}

function AdminDashboard() {
  const prefersReducedMotion = useReducedMotion()
  const { token, logout } = useAdminAuth()

  const [period, setPeriod] = useState('Week')
  const [dashboardData, setDashboardData] = useState(() =>
    emptyDashboard('Week')
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [activeBar, setActiveBar] = useState(null)
  const [hoveredBar, setHoveredBar] = useState(null)
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [isAddHovered, setIsAddHovered] = useState(false)

  // Only the latest request may update the page.
  const latestRequest = useRef(0)

  const loadDashboard = useCallback(
    async (selectedPeriod) => {
      const requestId = ++latestRequest.current
      setLoading(true)
      setError('')

      try {
        const headers = {
          Accept: 'application/json',
        }

        if (token) {
          headers.Authorization = `Bearer ${token}`
        }

        const res = await fetch(
          `${API_BASE}/dashboard?period=${encodeURIComponent(selectedPeriod)}`,
          {
            method: 'GET',
            headers,
          }
        )

        const json = await res.json().catch(() => null)

        if (requestId !== latestRequest.current) return

        if (res.status === 401) {
          if (typeof logout === 'function') {
            await logout()
          }
          throw new Error(
            json?.message || 'Your session has expired. Please sign in again.'
          )
        }

        if (!res.ok || !json?.success || !json?.data) {
          throw new Error(
            json?.message || 'Unable to load dashboard analytics.'
          )
        }

        setDashboardData(normalizeDashboard(json.data, selectedPeriod))
      } catch (err) {
        if (requestId !== latestRequest.current) return
        // Don't show the previous period's figures under the new label.
        setDashboardData(emptyDashboard(selectedPeriod))
        setError(err?.message || 'Failed to load dashboard data.')
      } finally {
        if (requestId === latestRequest.current) {
          setLoading(false)
        }
      }
    },
    [token, logout]
  )

  useEffect(() => {
    loadDashboard(period)
  }, [period, loadDashboard])

  const currentChart = dashboardData.chart
  const highlightedIndex = hoveredBar ?? activeBar

  // Point values are percentages of the chart's top, so work the top back out.
  const peak = currentChart.points.reduce(
    (best, p) => (Number(p.value) > Number(best?.value || 0) ? p : best),
    null
  )
  const chartTop = peak
    ? (Number(peak.amount || 0) * 100) / Number(peak.value)
    : 0
  const axisLabel = (fraction) =>
    chartTop
      ? `₦${Math.round(chartTop * fraction).toLocaleString()}`
      : ''

  const visibleOrders = useMemo(() => {
    const orders = Array.isArray(dashboardData.recentOrders)
      ? dashboardData.recentOrders
      : []
    if (statusFilter === 'All') return orders
    return orders.filter((order) => order.status === statusFilter)
  }, [dashboardData.recentOrders, statusFilter])

  const handleExportCsv = () => {
    const rows = [
      [
        'Order ID',
        'Customer',
        'Fragrance',
        'Amount',
        'Net Paid',
        'Refunded',
        'Date',
        'Status',
      ],
      ...visibleOrders.map((o) => [
        o.id,
        o.customer,
        o.product,
        o.amount,
        o.netPaid ?? o.amount,
        o.refunded ?? '₦0.00',
        o.date,
        o.status,
      ]),
    ]

    const csv = rows
      .map((r) =>
        r.map(toCsvCell).join(',')
      )
      .join('\n')

    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute(
      'download',
      `fays-parfique-recent-orders-${period.toLowerCase()}.csv`
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 overflow-x-clip bg-[#F8F6F1] p-3.5 pb-14 font-sans text-[#171512] antialiased sm:space-y-7 sm:p-6 lg:p-8">
      {/* Editorial Header & Primary Actions */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col justify-between gap-4 border-b border-[#E6DFD1] pb-5 sm:flex-row sm:items-end sm:pb-6"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-px w-5 bg-[#B18B50]" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
              Store Overview
            </p>
          </div>
          <h2 className="mt-1.5 font-serif text-2xl font-normal tracking-[-0.015em] text-[#171512] sm:text-[32px]">
            Welcome back, Admin<span className="italic text-[#B18B50]">.</span>
          </h2>
          <p className="mt-1.5 text-[12px] text-[#6E665B] sm:text-[12.5px]">
            Affordable scents, fair pricing, and swift dispatch performance at a glance.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={loading || visibleOrders.length === 0}
            className="disabled:cursor-not-allowed disabled:opacity-50 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-sm border border-[#DDD4C6] bg-[#FCFBF8] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#4B4339] transition-colors hover:border-[#B18B50] hover:text-[#171512] sm:min-h-[40px] sm:w-auto"
          >
            <Download size={13} strokeWidth={1.8} />
            <span>Export</span>
          </button>

          <Link
            to="/admin/products"
            onMouseEnter={() => setIsAddHovered(true)}
            onMouseLeave={() => setIsAddHovered(false)}
            onFocus={() => setIsAddHovered(true)}
            onBlur={() => setIsAddHovered(false)}
            style={{
              backgroundColor: isAddHovered ? '#B18B50' : '#171512',
              color: isAddHovered ? '#171512' : '#E8D5B2',
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-sm px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] transition-colors duration-200 sm:min-h-[40px] sm:w-auto"
          >
            <Plus
              size={13}
              strokeWidth={2}
              style={{ color: isAddHovered ? '#171512' : '#E8D5B2' }}
            />
            <span style={{ color: isAddHovered ? '#171512' : '#E8D5B2' }}>
              Add Product
            </span>
          </Link>
        </div>
      </motion.div>

      {error && (
        <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
          {error}
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {dashboardData.stats.map((stat, index) => {
          const Icon = STAT_ICONS[stat.key] || Package

          return (
            <motion.div
              key={stat.key || stat.title}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
              className="min-w-0 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-3.5 transition-colors hover:border-[#C9B38C] sm:p-5"
            >
              <div className="flex items-center justify-between gap-1.5">
                <p className="truncate text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#7A7165] sm:text-[10.5px] sm:tracking-[0.14em]">
                  {stat.title}
                </p>

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-[#E6DEC9] bg-[#F4EFE4] text-[#9A7A48] sm:h-9 sm:w-9">
                  <Icon size={15} strokeWidth={1.7} />
                </div>
              </div>

              <p className="mt-3 font-serif text-[21px] font-normal tabular-nums tracking-tight text-[#171512] sm:mt-4 sm:text-[26px]">
                {loading ? '—' : stat.value}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#F0ECE4] pt-2 sm:mt-3 sm:gap-2 sm:pt-2.5">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold tabular-nums sm:text-[10.5px] ${
                    stat.positive ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {stat.positive ? (
                    <TrendingUp size={12} />
                  ) : (
                    <TrendingDown size={12} />
                  )}
                  <span>{stat.change}</span>
                </span>

                <span className="truncate text-[10px] text-[#8E8375] sm:text-[10.5px]">
                  {stat.description}
                </span>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Revenue Analytics & Order Breakdown */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-3">
        {/* Revenue Bar Chart */}
        <div className="min-w-0 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-4 sm:p-6 xl:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48]">
                Revenue Analytics · {period}
              </p>
              <h3 className="mt-1 font-serif text-[23px] font-normal tabular-nums text-[#171512] sm:mt-1.5 sm:text-[26px]">
                {loading ? '—' : currentChart.headline}
              </h3>
              <p className="mt-1 text-[11px] font-medium text-[#6E665B]">
                <span>{currentChart.note}</span>
              </p>
            </div>

            <div
              role="group"
              aria-label="Chart timeframe"
              className="inline-flex w-fit rounded-sm border border-[#E4DDD0] bg-[#F8F6F1] p-1"
            >
              {PERIODS.map((item) => {
                const isSelected = period === item
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setPeriod(item)
                      setActiveBar(null)
                      setHoveredBar(null)
                    }}
                    className={`min-h-[32px] rounded-sm px-3 py-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                      isSelected
                        ? 'bg-[#171512] text-[#E8D5B2]'
                        : 'text-[#6E665B] hover:text-[#171512]'
                    }`}
                  >
                    {item}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Chart Canvas */}
          <div className="mt-6 sm:mt-8">
            <div className="flex h-[185px] sm:h-[215px]">
              <div className="flex flex-col justify-between pb-6 pr-2 text-right text-[9px] tabular-nums text-[#9C907E] sm:pr-3 sm:text-[9.5px]">
                <span>{currentChart.maxLabel || '₦0'}</span>
                <span>{axisLabel(0.75)}</span>
                <span>{axisLabel(0.5)}</span>
                <span>{axisLabel(0.25)}</span>
                <span>₦0</span>
              </div>

              <div className="relative flex min-w-0 flex-1 items-end justify-between gap-1 border-b border-[#E6DFD1] sm:gap-2">
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                  {[0, 1, 2, 3, 4].map((line) => (
                    <div
                      key={line}
                      className="border-t border-dashed border-[#ECE6DA]"
                    />
                  ))}
                </div>

                {(currentChart.points || []).map((point, index) => {
                  const isHighlighted = highlightedIndex === index
                  const formattedAmount = `₦${Number(point.amount || 0).toLocaleString()}`
                  const safeValue = Math.max(
                    0,
                    Math.min(100, Number(point.value || 0))
                  )

                  return (
                    <button
                      key={`${point.day}-${index}`}
                      type="button"
                      onMouseEnter={() => setHoveredBar(index)}
                      onMouseLeave={() => setHoveredBar(null)}
                      onFocus={() => setHoveredBar(index)}
                      onBlur={() => setHoveredBar(null)}
                      onClick={() =>
                        setActiveBar((prev) => (prev === index ? null : index))
                      }
                      aria-label={`${point.day}: ${formattedAmount}`}
                      className="group relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end focus:outline-none"
                    >
                      {isHighlighted && (
                        <span className="pointer-events-none absolute bottom-full mb-2 whitespace-nowrap rounded-sm border border-[#C5A46D]/40 bg-[#171512] px-2 py-1 text-[9px] font-medium tabular-nums text-[#E8D5B2] shadow-sm sm:text-[9.5px]">
                          {formattedAmount}
                        </span>
                      )}

                      <motion.div
                        initial={prefersReducedMotion ? false : { height: 0 }}
                        animate={{ height: `${safeValue}%` }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { duration: 0.45, delay: index * 0.035 }
                        }
                        className={`w-full max-w-[34px] rounded-t-xs transition-colors ${
                          isHighlighted
                            ? 'bg-[#9A7A48]'
                            : 'bg-[#DECBA8] group-hover:bg-[#B18B50]'
                        }`}
                      />

                      <span
                        className={`absolute -bottom-6 max-w-full truncate text-[8.5px] transition-colors sm:text-[9.5px] ${
                          isHighlighted
                            ? 'font-semibold text-[#171512]'
                            : 'text-[#8E8375]'
                        }`}
                      >
                        {point.day}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Order Status Distribution */}
        <div className="flex min-w-0 flex-col justify-between rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-4 sm:p-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48]">
              Order Overview
            </p>
            <h3 className="mt-1 font-serif text-xl font-normal tabular-nums text-[#171512] sm:mt-1.5 sm:text-2xl">
              {loading ? '—' : `${dashboardData.totalOrdersCount} Orders`}
            </h3>

            <div className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
              {(dashboardData.orderBreakdown || []).map((item) => (
                <div key={item.label}>
                  <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
                    <span className="text-[#5C5347]">{item.label}</span>
                    <span className="font-semibold tabular-nums text-[#171512]">
                      {item.count}{' '}
                      <span className="text-[10px] font-normal text-[#8E8375]">
                        ({item.percent}%)
                      </span>
                    </span>
                  </div>

                  <div className="h-1.5 overflow-hidden rounded-full bg-[#EFEAE0]">
                    <motion.div
                      initial={prefersReducedMotion ? false : { width: 0 }}
                      animate={{ width: `${item.percent}%` }}
                      transition={
                        prefersReducedMotion ? { duration: 0 } : { duration: 0.65 }
                      }
                      className={`h-full rounded-full ${item.barClass}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Link
            to="/admin/orders"
            className="mt-6 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-sm border border-[#DDD4C6] bg-[#F8F6F1] py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#171512] transition-colors hover:border-[#B18B50] hover:bg-[#171512] hover:text-[#E8D5B2] sm:mt-7 sm:min-h-[40px]"
          >
            <span>View All Orders</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {/* Recent Orders with Interactive Status Filter */}
      <div className="min-w-0 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8]">
        <div className="flex flex-col justify-between gap-3.5 border-b border-[#EAE4DA] p-4 sm:p-5 sm:px-6 lg:flex-row lg:items-center">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48]">
              Order Management
            </p>
            <h3 className="mt-1 font-serif text-lg font-normal text-[#171512] sm:text-xl">
              Recent Orders
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {['All', 'Completed', 'Processing', 'Pending', 'Cancelled'].map(
              (tab) => {
                const active = statusFilter === tab
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab)
                      setSelectedOrderId(null)
                    }}
                    className={`min-h-[30px] rounded-full border px-2.5 py-1 text-[10px] font-medium transition-colors sm:px-3 ${
                      active
                        ? 'border-[#171512] bg-[#171512] text-[#E8D5B2]'
                        : 'border-[#E4DDD0] bg-[#F8F6F1] text-[#6E665B] hover:border-[#B18B50] hover:text-[#171512]'
                    }`}
                  >
                    {tab}
                  </button>
                )
              }
            )}

            <Link
              to="/admin/orders"
              className="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9A7A48] transition-colors hover:text-[#171512] sm:ml-1"
            >
              <span>View All</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        {visibleOrders.length === 0 ? (
          <div className="p-8 text-center text-[12.5px] text-[#6E665B]">
            {loading ? 'Loading recent orders...' : 'No orders found for this view.'}
          </div>
        ) : (
          <>
            {/* Mobile Stacked Order List (< md) */}
            <div className="divide-y divide-[#EAE4DA] md:hidden">
              {visibleOrders.map((order) => {
                const isExpanded = selectedOrderId === order.id
                return (
                  <div
                    key={order.id}
                    className={`space-y-2.5 p-4 transition-colors ${
                      isExpanded ? 'bg-[#F8F4EC]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DECAA7]/60 bg-[#F4EFE4] text-[10px] font-semibold text-[#8B6B3B]">
                          {order.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium text-[#171512]">
                            {order.customer}
                          </p>
                          <p className="text-[10.5px] font-semibold tabular-nums text-[#9A7A48]">
                            {order.id} ·{' '}
                            <span className="font-normal text-[#8E8375]">
                              {order.date}
                            </span>
                          </p>
                        </div>
                      </div>

                      <StatusBadge status={order.status} />
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-sm border border-[#EFEAE0] bg-[#F8F6F1] px-3 py-2">
                      <span className="truncate text-[11.5px] text-[#5C5347]">
                        {order.product}
                      </span>
                      <span className="shrink-0 text-[12px] font-semibold tabular-nums text-[#171512]">
                        {order.amount}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-[10.5px] text-[#6E665B]">
                        {isExpanded
                          ? `Net paid: ${order.netPaid || order.amount} · Refunded: ${
                              order.refunded || '₦0.00'
                            } · Woo: ${order.wooStatus || order.status}`
                          : 'Tap inspect for quick summary'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedOrderId((prev) =>
                            prev === order.id ? null : order.id
                          )
                        }
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-sm border border-[#E2DACB] bg-[#FCFBF8] px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#171512]"
                      >
                        <Eye size={13} className="text-[#9A7A48]" />
                        <span>{isExpanded ? 'Hide' : 'Inspect'}</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Desktop Table (md and up) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-[#EFEAE0] bg-[#F8F6F1]">
                    {[
                      'Order ID',
                      'Customer',
                      'Fragrance',
                      'Amount',
                      'Date',
                      'Status',
                      '',
                    ].map((heading) => (
                      <th
                        key={heading || 'actions'}
                        className="px-5 py-3 text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#8E8375]"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {visibleOrders.map((order) => {
                    const isExpanded = selectedOrderId === order.id
                    return (
                      <Fragment key={order.id}>
                        <tr
                          className={`border-b border-[#F2EDE4] transition-colors last:border-0 ${
                            isExpanded ? 'bg-[#F8F4EC]' : 'hover:bg-[#FAF8F3]'
                          }`}
                        >
                          <td className="px-5 py-4 text-[11.5px] font-semibold tabular-nums text-[#9A7A48]">
                            {order.id}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DECAA7]/60 bg-[#F4EFE4] text-[10px] font-semibold text-[#8B6B3B]">
                                {order.initials}
                              </div>
                              <span className="text-[12px] font-medium text-[#171512]">
                                {order.customer}
                              </span>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-[12px] text-[#5C5347]">
                            {order.product}
                          </td>

                          <td className="px-5 py-4 text-[12px] font-semibold tabular-nums text-[#171512]">
                            {order.amount}
                          </td>

                          <td className="px-5 py-4 text-[11px] text-[#8E8375]">
                            {order.date}
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge status={order.status} />
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedOrderId((prev) =>
                                  prev === order.id ? null : order.id
                                )
                              }
                              aria-label={`Inspect ${order.id}`}
                              aria-expanded={isExpanded}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-[#8E8375] transition-colors hover:bg-[#EFEAE0] hover:text-[#171512]"
                            >
                              <Eye size={15} />
                            </button>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="border-b border-[#EFEAE0] bg-[#F8F4EC]">
                            <td colSpan={7} className="px-5 py-3.5">
                              <div className="flex flex-wrap items-center justify-between gap-4 text-[11.5px] text-[#5C5347]">
                                <div className="flex flex-wrap items-center gap-6">
                                  <span>
                                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8E8375]">
                                      Net Paid:{' '}
                                    </span>
                                    <strong className="tabular-nums text-[#171512]">
                                      {order.netPaid || order.amount}
                                    </strong>
                                  </span>
                                  <span>
                                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8E8375]">
                                      Refunded:{' '}
                                    </span>
                                    <strong className="tabular-nums text-[#171512]">
                                      {order.refunded || '₦0.00'}
                                    </strong>
                                  </span>
                                  <span>
                                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8E8375]">
                                      Woo Status:{' '}
                                    </span>
                                    <strong className="uppercase text-[#171512]">
                                      {order.wooStatus || order.status}
                                    </strong>
                                  </span>
                                </div>

                                <Link
                                  to="/admin/orders"
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9A7A48] hover:text-[#171512]"
                                >
                                  <span>Manage Order</span>
                                  <ArrowUpRight size={13} />
                                </Link>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Top Selling Fragrances */}
      <div className="min-w-0 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48]">
              Product Performance
            </p>
            <h3 className="mt-1 font-serif text-lg font-normal text-[#171512] sm:text-xl">
              Best Sellers
            </h3>
          </div>

          <Link
            to="/admin/products"
            className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9A7A48] transition-colors hover:text-[#171512]"
          >
            <span>View Products</span>
            <ArrowUpRight size={13} />
          </Link>
        </div>

        {(dashboardData.topProducts || []).length === 0 ? (
          <p className="mt-5 text-[12.5px] text-[#6E665B]">
            {loading ? 'Loading best sellers...' : 'No bestseller data recorded yet.'}
          </p>
        ) : (
          <div className="mt-4 grid gap-3.5 sm:mt-5 sm:gap-4 md:grid-cols-3">
            {dashboardData.topProducts.map((product, index) => (
              <Link
                key={product.id}
                to={`/product/${product.id}`}
                className="group flex min-w-0 items-center gap-3.5 rounded-sm border border-[#EAE4DA] bg-[#FBF9F5] p-3 transition-all hover:border-[#B18B50] hover:bg-[#FCFBF8] sm:gap-4 sm:p-3.5"
              >
                <div className="h-[76px] w-[62px] shrink-0 overflow-hidden rounded-xs bg-[#EFEAE0] sm:h-[82px] sm:w-[68px]">
                  {product.image && (
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                    #{index + 1} Bestseller
                  </p>

                  <h4 className="mt-0.5 truncate font-serif text-[15px] font-normal text-[#171512] group-hover:text-[#8B6B3B]">
                    {product.name}
                  </h4>

                  <p className="mt-0.5 truncate text-[11px] text-[#6E665B]">
                    {product.category} · {product.sold} sold
                  </p>

                  <p className="mt-2 text-[12px] font-semibold tabular-nums text-[#171512]">
                    {product.revenue}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Subtle Footer Mark */}
      <div className="flex items-center justify-center gap-2 pt-1 text-[10.5px] text-[#8E8375]">
        <Sparkles size={12} className="text-[#B18B50]" />
        <span>Fay'sParfique Store Administration</span>
      </div>
    </div>
  )
}

export default AdminDashboard