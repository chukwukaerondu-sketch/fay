import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  Users,
  Eye,
  ShoppingBag,
  Wallet,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  CalendarDays,
  MousePointerClick,
  Package,
  Smartphone,
  Monitor,
  Tablet,
  Search,
  Heart,
  MessageCircle,
  ShoppingCart,
  CreditCard,
  Download,
  AlertCircle,
  CheckCircle2,
  BarChart3,
  Globe,
  Sparkles,
  Filter,
} from 'lucide-react'

import { useAdminAuth } from '../context/AdminAuthContext'

const API_BASE =
  'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'

const formatNGN = (amount) => {
  const numeric = Number(amount ?? 0)
  if (!Number.isFinite(numeric)) return '₦0'

  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(numeric)
  } catch {
    return `₦${numeric.toLocaleString('en-NG', {
      minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`
  }
}

const formatCount = (value) =>
  new Intl.NumberFormat('en-NG').format(Number(value || 0))

const formatPercent = (value) =>
  `${Number(value || 0).toFixed(2)}%`

const getDateString = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getRange = (days) => {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - (days - 1))
  return {
    from: getDateString(from),
    to: getDateString(to),
  }
}

const getErrorMessage = (data, fallback) =>
  data?.message ||
  data?.data?.message ||
  data?.error ||
  fallback

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'amber',
  featured = false,
}) => {
  const accents = {
    amber: 'bg-[#B58A43]/12 text-[#9A7232] border-[#E4D3B2]',
    green: 'bg-emerald-500/10 text-emerald-700 border-emerald-200/70',
    blue: 'bg-sky-500/10 text-sky-700 border-sky-200/70',
    purple: 'bg-amber-900/10 text-[#5C4624] border-[#DFD2BC]',
    rose: 'bg-rose-500/10 text-rose-700 border-rose-200/70',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      style={
        featured
          ? { backgroundColor: '#171512', borderColor: '#2E281F' }
          : undefined
      }
      className={`group relative overflow-hidden rounded-2xl border p-5 transition-all duration-200 ${
        featured
          ? 'text-[#FCFBF8] shadow-[0_18px_38px_-18px_rgba(23,21,18,0.45)]'
          : 'border-[#E6DEC8] bg-[#FCFBF8] text-[#171512] shadow-[0_10px_28px_-22px_rgba(23,21,18,0.28)] hover:border-[#C5A46D]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            style={featured ? { color: '#C6B9A3' } : undefined}
            className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#857B6B]"
          >
            {title}
          </p>

          <h3
            style={featured ? { color: '#FCFBF8' } : undefined}
            className="mt-2.5 truncate font-serif text-2xl font-normal tracking-tight text-[#171512] tabular-nums sm:text-[28px]"
          >
            {value}
          </h3>

          {subtitle && (
            <p
              style={featured ? { color: '#A99C87' } : undefined}
              className="mt-2 truncate text-xs text-[#7D7364] tabular-nums"
            >
              {subtitle}
            </p>
          )}
        </div>

        <div
          style={
            featured
              ? {
                  backgroundColor: '#231F19',
                  borderColor: 'rgba(197, 164, 109, 0.35)',
                  color: '#E8D5B2',
                }
              : undefined
          }
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${
            featured
              ? ''
              : accents[accent] || accents.amber
          }`}
        >
          <Icon size={18} strokeWidth={1.75} />
        </div>
      </div>
    </motion.div>
  )
}

const SectionTitle = ({ title, subtitle, action }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#EFE9DC] pb-3.5">
    <div>
      <h2 className="font-serif text-xl font-normal tracking-tight text-[#171512] sm:text-2xl">
        {title}
      </h2>

      {subtitle && (
        <p className="mt-1 text-xs text-[#7D7364] sm:text-sm">
          {subtitle}
        </p>
      )}
    </div>

    {action}
  </div>
)

const EmptyState = ({
  message = 'No data available for this period.',
}) => (
  <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-[#E2D8C5] bg-[#F8F6F1]/70 px-4 py-8 text-center">
    <BarChart3 size={28} className="text-[#B58A43]/70" strokeWidth={1.5} />
    <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#7D7364] sm:text-sm">
      {message}
    </p>
  </div>
)

function AdminAnalytics() {
  const { admin, loading: authLoading } = useAdminAuth()

  const initialRange = useMemo(() => getRange(30), [])

  const [dateFrom, setDateFrom] = useState(initialRange.from)
  const [dateTo, setDateTo] = useState(initialRange.to)
  const [activeRange, setActiveRange] = useState('30')

  const [report, setReport] = useState(null)
  const [recentEvents, setRecentEvents] = useState([])
  const [eventFilter, setEventFilter] = useState('all')
  const [hoveredDay, setHoveredDay] = useState(null)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)

  const overview = report?.overview || {}
  const funnel = report?.funnel || {}

  const fetchAnalytics = useCallback(async (isRefresh = false) => {
    if (authLoading) return

    const token = admin?.token

    if (!token) {
      setError(
        'Your admin session could not be verified. Please sign in again.'
      )
      setLoading(false)
      setRefreshing(false)
      return
    }

    if (!dateFrom || !dateTo) {
      setError('Please select a valid reporting period.')
      setLoading(false)
      setRefreshing(false)
      return
    }

    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    setError('')

    try {
      const query = new URLSearchParams({
        from: dateFrom,
        to: dateTo,
      })

      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      }

      const [reportResponse, eventsResponse] = await Promise.all([
        fetch(`${API_BASE}/analytics/report?${query.toString()}`, {
          method: 'GET',
          headers,
        }),
        fetch(`${API_BASE}/analytics/events?${query.toString()}&limit=100`, {
          method: 'GET',
          headers,
        }),
      ])

      const reportData = await reportResponse.json().catch(() => ({}))
      const eventsData = await eventsResponse.json().catch(() => ({}))

      if (reportResponse.status === 401 || eventsResponse.status === 401) {
        throw new Error(
          'Your admin session has expired or is invalid. Please sign in again.'
        )
      }

      if (reportResponse.status === 403) {
        throw new Error(
          'Your account does not have permission to view store analytics.'
        )
      }

      if (!reportResponse.ok) {
        throw new Error(
          getErrorMessage(reportData, 'Unable to load analytics report.')
        )
      }

      if (!reportData?.success || !reportData?.data) {
        throw new Error(
          getErrorMessage(
            reportData,
            'The analytics API returned an invalid report.'
          )
        )
      }

      setReport(reportData.data)

      if (eventsResponse.ok && eventsData?.success) {
        setRecentEvents(eventsData?.data?.events || [])
      } else {
        setRecentEvents([])
      }

      setLastUpdated(new Date())
    } catch (err) {
      console.error('Analytics loading error:', err)
      setError(err.message || 'Unable to load store analytics.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [dateFrom, dateTo, admin?.token, authLoading])

  useEffect(() => {
    if (!authLoading) {
      fetchAnalytics()
    }
  }, [authLoading, fetchAnalytics])

  const selectRange = (days) => {
    const range = getRange(days)
    setActiveRange(String(days))
    setDateFrom(range.from)
    setDateTo(range.to)
  }

  const applyCustomRange = () => {
    if (!dateFrom || !dateTo) {
      setError('Please select both dates.')
      return
    }

    if (dateFrom > dateTo) {
      setError('The start date cannot be after the end date.')
      return
    }

    setActiveRange('custom')
    fetchAnalytics(true)
  }

  const exportEvents = () => {
    if (!recentEvents.length) return

    const columns = [
      'event_name',
      'page_path',
      'product_id',
      'product_name',
      'category_name',
      'quantity',
      'value_ngn',
      'currency',
      'source',
      'medium',
      'campaign',
      'device_type',
      'created_at',
    ]

    const escapeCSV = (value) => {
      const text = String(value ?? '')
      return `"${text.replace(/"/g, '""')}"`
    }

    const csv = [
      columns.join(','),
      ...recentEvents.map((event) =>
        [
          escapeCSV(event.event_name),
          escapeCSV(event.page_path),
          escapeCSV(event.product_id),
          escapeCSV(event.product_name),
          escapeCSV(event.category_name),
          escapeCSV(event.quantity),
          escapeCSV(event.value),
          escapeCSV('NGN'),
          escapeCSV(event.source),
          escapeCSV(event.medium),
          escapeCSV(event.campaign),
          escapeCSV(event.device_type),
          escapeCSV(event.created_at),
        ].join(',')
      ),
    ].join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `fays-parfique-ngn-analytics-${dateFrom}-to-${dateTo}.csv`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const daily = report?.daily || []
  const topProducts = report?.topProducts || []
  const trafficSources = report?.trafficSources || []
  const devices = report?.devices || []

  const maxDailyMetric = Math.max(
    1,
    ...daily.map((item) =>
      Math.max(Number(item.pageViews || 0), Number(item.visitors || 0))
    )
  )

  const totalDeviceVisitors = devices.reduce(
    (total, item) => total + Number(item.visitors || 0),
    0
  )

  const avgDailyVisitors = daily.length
    ? Math.round(
        daily.reduce((sum, item) => sum + Number(item.visitors || 0), 0) /
          daily.length
      )
    : 0

  const funnelItems = useMemo(() => {
    const productViews = Number(funnel.productViews || 0)
    const addToCart = Number(funnel.addToCart || 0)
    const checkoutStarted = Number(funnel.checkoutStarted || 0)
    const ordersCreated = Number(funnel.ordersCreated || 0)

    return [
      {
        label: 'Product views',
        value: productViews,
        rateLabel: '100% base',
        icon: Eye,
        barClass: 'bg-[#9A7232]',
      },
      {
        label: 'Add to bag',
        value: addToCart,
        rateLabel: productViews
          ? `${((addToCart / productViews) * 100).toFixed(1)}% of views`
          : '—',
        icon: ShoppingCart,
        barClass: 'bg-[#171512]',
      },
      {
        label: 'Checkout started',
        value: checkoutStarted,
        rateLabel: addToCart
          ? `${((checkoutStarted / addToCart) * 100).toFixed(1)}% of bag`
          : '—',
        icon: CreditCard,
        barClass: 'bg-[#B58A43]',
      },
      {
        label: 'Orders created',
        value: ordersCreated,
        rateLabel: checkoutStarted
          ? `${((ordersCreated / checkoutStarted) * 100).toFixed(1)}% of checkout`
          : '—',
        icon: ShoppingBag,
        barClass: 'bg-emerald-600',
      },
    ]
  }, [funnel])

  const eventCategories = useMemo(() => {
    const set = new Set(['all'])
    recentEvents.forEach((ev) => {
      if (ev?.event_name) set.add(ev.event_name)
    })
    return Array.from(set)
  }, [recentEvents])

  const filteredEvents = useMemo(() => {
    if (eventFilter === 'all') return recentEvents
    return recentEvents.filter((ev) => ev.event_name === eventFilter)
  }, [recentEvents, eventFilter])

  const formatEventName = (eventName = '') =>
    eventName
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')

  const eventIcon = (eventName = '') => {
    if (eventName.includes('product')) return Package
    if (eventName.includes('cart') || eventName.includes('bag'))
      return ShoppingCart
    if (eventName.includes('checkout')) return CreditCard
    if (eventName.includes('wishlist')) return Heart
    if (eventName.includes('whatsapp')) return MessageCircle
    if (eventName.includes('search')) return Search
    if (eventName.includes('order')) return ShoppingBag
    return Activity
  }

  if (authLoading || (loading && !report)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center rounded-2xl border border-[#E6DEC8] bg-[#F8F6F1]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[#DFD5C3] border-t-[#B58A43]" />
          <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-[#7D7364]">
            {authLoading
              ? 'Verifying administrator session...'
              : 'Preparing Naira analytics...'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-7 bg-[#F8F6F1]/50 pb-10 font-sans text-[#171512]">
      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6DEC8] bg-[#FCFBF8] p-5 shadow-[0_12px_30px_-24px_rgba(23,21,18,0.35)] sm:flex-row sm:items-center sm:p-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9A7232]">
            <Sparkles size={12} />
            <span>Store Intelligence · NGN (₦)</span>
          </div>

          <h1 className="mt-1.5 font-serif text-2xl font-normal tracking-tight text-[#171512] sm:text-3xl">
            Analytics Overview
            <span className="ml-1 italic text-[#B58A43]">.</span>
          </h1>

          <p className="mt-1.5 text-xs text-[#7D7364] sm:text-sm">
            Track daily visitors, shopper intent, and Naira revenue across your
            storefront.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exportEvents}
            disabled={!recentEvents.length}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DFD5C3] bg-[#F8F6F1] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#38332C] transition hover:border-[#B58A43] hover:bg-[#F2ECE0] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={15} className="text-[#9A7232]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => fetchAnalytics(true)}
            disabled={refreshing}
            style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#C5A46D]/50 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition hover:opacity-95 disabled:opacity-60"
          >
            <RefreshCw
              size={15}
              className={refreshing ? 'animate-spin' : ''}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div className="rounded-2xl border border-[#E6DEC8] bg-[#FCFBF8] p-4 sm:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#514B42]">
            <CalendarDays size={16} className="text-[#9A7232]" />
            <span>Reporting Window</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { label: '7 Days', value: '7' },
              { label: '30 Days', value: '30' },
              { label: '90 Days', value: '90' },
              { label: '12 Months', value: '365' },
            ].map((range) => {
              const active = activeRange === range.value
              return (
                <button
                  key={range.value}
                  type="button"
                  onClick={() => selectRange(Number(range.value))}
                  style={
                    active
                      ? { backgroundColor: '#171512', color: '#E8D5B2' }
                      : undefined
                  }
                  className={`rounded-lg px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition ${
                    active
                      ? ''
                      : 'border border-[#E6DEC8] bg-[#F8F6F1] text-[#6E665B] hover:border-[#C5A46D] hover:text-[#171512]'
                  }`}
                >
                  {range.label}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A8174]">
                From
              </label>
              <input
                type="date"
                value={dateFrom}
                max={dateTo}
                onChange={(e) => {
                  setDateFrom(e.target.value)
                  setActiveRange('custom')
                }}
                className="rounded-lg border border-[#DDD4C6] bg-white px-3 py-2 text-xs text-[#171512] outline-none focus:border-[#B58A43]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A8174]">
                To
              </label>
              <input
                type="date"
                value={dateTo}
                min={dateFrom}
                max={getDateString(new Date())}
                onChange={(e) => {
                  setDateTo(e.target.value)
                  setActiveRange('custom')
                }}
                className="rounded-lg border border-[#DDD4C6] bg-white px-3 py-2 text-xs text-[#171512] outline-none focus:border-[#B58A43]"
              />
            </div>

            <button
              type="button"
              onClick={applyCustomRange}
              disabled={refreshing}
              style={{ backgroundColor: '#B58A43', color: '#171512' }}
              className="rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] transition hover:opacity-90 disabled:opacity-50"
            >
              Apply
            </button>
          </div>
        </div>

        {lastUpdated && (
          <p className="mt-3 text-[11px] text-[#8A8174] tabular-nums">
            Last synced: {lastUpdated.toLocaleString('en-NG')} · Currency: NGN
            (₦)
          </p>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/90 p-4 text-sm text-rose-800">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Unable to load analytics</p>
            <p className="mt-0.5 text-xs">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => fetchAnalytics(true)}
            className="shrink-0 text-xs font-bold uppercase tracking-wider underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div>
        <SectionTitle
          title="Performance overview"
          subtitle="Core Naira revenue, visitor volume, and conversion metrics."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Net Revenue (₦)"
            value={formatNGN(overview.netRevenue)}
            subtitle={`${formatNGN(overview.grossRevenue)} gross revenue`}
            icon={Wallet}
            featured
          />

          <StatCard
            title="Paid Orders"
            value={formatCount(overview.paidOrders)}
            subtitle={`${formatCount(overview.ordersCreated)} orders created`}
            icon={ShoppingBag}
            accent="green"
          />

          <StatCard
            title="Unique Visitors"
            value={formatCount(overview.uniqueVisitors)}
            subtitle={`${formatCount(overview.sessions)} sessions · ~${formatCount(avgDailyVisitors)}/day`}
            icon={Users}
            accent="blue"
          />

          <StatCard
            title="Conversion Rate"
            value={formatPercent(overview.conversionRate)}
            subtitle="Paid orders divided by unique visitors"
            icon={TrendingUp}
            accent="purple"
          />

          <StatCard
            title="Page Views"
            value={formatCount(overview.pageViews)}
            subtitle="Total tracked storefront views"
            icon={Eye}
            accent="blue"
          />

          <StatCard
            title="Average Order Value"
            value={formatNGN(overview.averageOrderValue)}
            subtitle="Net Naira revenue per paid order"
            icon={CreditCard}
            accent="amber"
          />

          <StatCard
            title="Refunds (₦)"
            value={formatNGN(overview.refunds)}
            subtitle="Total refunded amount"
            icon={TrendingDown}
            accent="rose"
          />

          <StatCard
            title="Attributed Revenue"
            value={formatNGN(overview.attributedRevenue)}
            subtitle={`${formatCount(overview.attributedPaidOrders)} attributed paid orders`}
            icon={MousePointerClick}
            accent="green"
          />
        </div>
      </div>

      {/* Daily Activity & Visitors */}
      <div className="rounded-2xl border border-[#E6DEC8] bg-[#FCFBF8] p-5 sm:p-6">
        <SectionTitle
          title="Daily visitors & store activity"
          subtitle="Hover or tap any day to inspect daily visitors, page views, and Naira orders."
          action={
            hoveredDay && (
              <div className="rounded-lg border border-[#DECBA9] bg-[#F8F6F1] px-3 py-1.5 text-xs tabular-nums text-[#171512]">
                <span className="font-semibold">{hoveredDay.date}:</span>{' '}
                <span>{formatCount(hoveredDay.visitors)} visitors</span> ·{' '}
                <span>{formatCount(hoveredDay.pageViews)} views</span>
                {hoveredDay.revenue !== undefined && (
                  <>
                    {' '}
                    ·{' '}
                    <span className="font-semibold text-[#9A7232]">
                      {formatNGN(hoveredDay.revenue)}
                    </span>
                  </>
                )}
              </div>
            )
          }
        />

        {daily.length ? (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-5 text-xs text-[#6E665B]">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#B58A43]" />
                <span>Page views</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#171512]" />
                <span>Daily visitors</span>
              </div>
            </div>

            <div className="flex h-56 items-end gap-2 overflow-x-auto border-b border-[#EAE3D5] pb-2">
              {daily.map((item, index) => {
                const views = Number(item.pageViews || 0)
                const visitors = Number(item.visitors || 0)

                const viewHeight = Math.max(
                  views > 0 ? 6 : 0,
                  (views / maxDailyMetric) * 100
                )

                const visitorHeight = Math.max(
                  visitors > 0 ? 5 : 0,
                  (visitors / maxDailyMetric) * 100
                )

                return (
                  <button
                    key={`${item.date}-${index}`}
                    type="button"
                    onMouseEnter={() => setHoveredDay(item)}
                    onFocus={() => setHoveredDay(item)}
                    onClick={() => setHoveredDay(item)}
                    className="group flex min-w-[30px] flex-1 flex-col items-center justify-end focus:outline-none"
                  >
                    <div className="relative flex h-44 w-full items-end justify-center gap-[3px]">
                      <div
                        className="w-[45%] rounded-t-sm bg-[#B58A43]/85 transition-all group-hover:bg-[#9A7232]"
                        style={{ height: `${viewHeight}%` }}
                      />

                      <div
                        className="w-[45%] rounded-t-sm bg-[#171512] transition-all group-hover:bg-[#38332C]"
                        style={{ height: `${visitorHeight}%` }}
                      />
                    </div>

                    <span className="mt-2 whitespace-nowrap text-[9.5px] font-medium text-[#7D7364] tabular-nums">
                      {new Date(`${item.date}T00:00:00`).toLocaleDateString(
                        'en-NG',
                        { day: 'numeric', month: 'short' }
                      )}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Daily Breakdown Table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead>
                  <tr className="border-b border-[#EAE3D5] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A8174]">
                    <th className="pb-2.5">Date</th>
                    <th className="pb-2.5 text-right">Visitors</th>
                    <th className="pb-2.5 text-right">Sessions</th>
                    <th className="pb-2.5 text-right">Page Views</th>
                    <th className="pb-2.5 text-right">Orders</th>
                    <th className="pb-2.5 text-right">Revenue (₦)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE2] text-xs tabular-nums">
                  {daily
                    .slice()
                    .reverse()
                    .slice(0, 10)
                    .map((row, idx) => (
                      <tr
                        key={`day-row-${row.date}-${idx}`}
                        className="transition-colors hover:bg-[#F8F6F1]"
                      >
                        <td className="py-2.5 font-medium text-[#171512]">
                          {new Date(`${row.date}T00:00:00`).toLocaleDateString(
                            'en-NG',
                            {
                              weekday: 'short',
                              day: 'numeric',
                              month: 'short',
                            }
                          )}
                        </td>
                        <td className="py-2.5 text-right font-semibold text-[#171512]">
                          {formatCount(row.visitors)}
                        </td>
                        <td className="py-2.5 text-right text-[#6E665B]">
                          {formatCount(row.sessions ?? row.visitors)}
                        </td>
                        <td className="py-2.5 text-right text-[#6E665B]">
                          {formatCount(row.pageViews)}
                        </td>
                        <td className="py-2.5 text-right text-[#6E665B]">
                          {formatCount(row.orders)}
                        </td>
                        <td className="py-2.5 text-right font-semibold text-[#9A7232]">
                          {formatNGN(row.revenue)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <EmptyState message="Daily visitor and activity trends will appear once storefront events are recorded." />
        )}
      </div>

      {/* Funnel and Devices */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-[#E6DEC8] bg-[#FCFBF8] p-5 sm:p-6 xl:col-span-2">
          <SectionTitle
            title="Shopping funnel"
            subtitle="Step-by-step progression from bottle views to orders."
          />

          <div className="space-y-5">
            {funnelItems.map((item, index) => {
              const maxValue = Math.max(
                1,
                ...funnelItems.map((entry) => Number(entry.value))
              )
              const width = (Number(item.value) / maxValue) * 100
              const Icon = item.icon

              return (
                <div key={item.label}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#38332C]">
                      <Icon size={15} className="text-[#9A7232]" />
                      <span>{item.label}</span>
                    </div>

                    <div className="flex items-center gap-2.5 tabular-nums">
                      <span className="text-[11px] text-[#8A8174]">
                        {item.rateLabel}
                      </span>
                      <span className="text-sm font-bold text-[#171512]">
                        {formatCount(item.value)}
                      </span>
                    </div>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-[#EFE9DC]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${width}%` }}
                      transition={{ duration: 0.65, delay: index * 0.08 }}
                      className={`h-full rounded-full ${item.barClass}`}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#EAE3D5] pt-5">
            <div className="rounded-xl border border-[#ECE5D7] bg-[#F8F6F1] p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7D7364]">
                Wishlist additions
              </p>
              <p className="mt-1 font-serif text-xl text-[#171512] tabular-nums">
                {formatCount(funnel.wishlistAdds)}
              </p>
            </div>

            <div className="rounded-xl border border-[#ECE5D7] bg-[#F8F6F1] p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7D7364]">
                WhatsApp inquiries
              </p>
              <p className="mt-1 font-serif text-xl text-[#171512] tabular-nums">
                {formatCount(funnel.whatsappRedirects)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E6DEC8] bg-[#FCFBF8] p-5 sm:p-6">
          <SectionTitle
            title="Devices"
            subtitle="Visitor share across screen sizes."
          />

          {devices.length ? (
            <div className="space-y-5">
              {devices.map((item) => {
                const device = item.device || 'unknown'
                const visitors = Number(item.visitors || 0)
                const percent = totalDeviceVisitors
                  ? (visitors / totalDeviceVisitors) * 100
                  : 0

                const DeviceIcon =
                  device === 'mobile'
                    ? Smartphone
                    : device === 'tablet'
                      ? Tablet
                      : Monitor

                return (
                  <div key={device}>
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#38332C]">
                        <DeviceIcon size={16} className="text-[#9A7232]" />
                        <span>{device}</span>
                      </div>

                      <span className="text-xs font-bold text-[#171512] tabular-nums">
                        {formatCount(visitors)}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#EFE9DC]">
                      <div
                        className="h-full rounded-full bg-[#B58A43]"
                        style={{ width: `${percent}%` }}
                      />
                    </div>

                    <p className="mt-1 text-right text-[10px] text-[#8A8174] tabular-nums">
                      {formatPercent(percent)}
                    </p>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState message="Device breakdown will appear once visitor sessions are recorded." />
          )}
        </div>
      </div>

      {/* Top Products & Traffic Sources */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-[#E6DEC8] bg-[#FCFBF8] p-5 sm:p-6">
          <SectionTitle
            title="Top fragrances"
            subtitle="Bottles with the highest views and bag additions."
          />

          {topProducts.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[400px] text-left">
                <thead>
                  <tr className="border-b border-[#EAE3D5] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A8174]">
                    <th className="pb-3">Fragrance</th>
                    <th className="pb-3 text-right">Views</th>
                    <th className="pb-3 text-right">Added</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F1ECE2] tabular-nums">
                  {topProducts.map((product) => (
                    <tr
                      key={product.productId}
                      className="transition-colors hover:bg-[#F8F6F1]"
                    >
                      <td className="py-3.5 pr-3">
                        <p className="max-w-[230px] truncate text-xs font-semibold text-[#171512] sm:text-sm">
                          {product.name || `Product #${product.productId}`}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#8A8174]">
                          ID: {product.productId}
                        </p>
                      </td>

                      <td className="py-3.5 text-right text-xs font-medium text-[#514B42] sm:text-sm">
                        {formatCount(product.views)}
                      </td>

                      <td className="py-3.5 text-right text-xs font-semibold text-emerald-700 sm:text-sm">
                        {formatCount(product.addToCart)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState message="Top fragrances will appear once product views and bag events are logged." />
          )}
        </div>

        <div className="rounded-2xl border border-[#E6DEC8] bg-[#FCFBF8] p-5 sm:p-6">
          <SectionTitle
            title="Traffic sources"
            subtitle="Channels bringing visitors and sessions to your store."
          />

          {trafficSources.length ? (
            <div className="divide-y divide-[#F1ECE2]">
              {trafficSources.map((source, index) => (
                <div
                  key={`${source.source}-${source.medium}-${source.campaign}-${index}`}
                  className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6DEC8] bg-[#F8F6F1] text-[#9A7232]">
                      <Globe size={17} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold capitalize text-[#171512]">
                        {source.source || 'Direct'}
                      </p>

                      <p className="mt-0.5 truncate text-xs text-[#7D7364]">
                        {[source.medium, source.campaign]
                          .filter(Boolean)
                          .join(' · ') || 'Direct / Organic'}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-sm font-bold text-[#171512]">
                      {formatCount(source.visitors)} visitors
                    </p>

                    <p className="mt-0.5 text-[10.5px] text-[#8A8174]">
                      {formatCount(source.sessions)} sessions
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="Traffic source data will appear here." />
          )}
        </div>
      </div>

      {/* Recent Storefront Activity */}
      <div className="rounded-2xl border border-[#E6DEC8] bg-[#FCFBF8] p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE9DC] pb-3.5">
          <div>
            <h2 className="font-serif text-xl font-normal text-[#171512] sm:text-2xl">
              Recent storefront activity
            </h2>
            <p className="mt-1 text-xs text-[#7D7364] sm:text-sm">
              Live log of recent customer interactions in Naira (₦) context.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {eventCategories.length > 1 && (
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD4C6] bg-white px-2.5 py-1.5 text-xs text-[#514B42]">
                <Filter size={13} className="text-[#9A7232]" />
                <select
                  value={eventFilter}
                  onChange={(e) => setEventFilter(e.target.value)}
                  aria-label="Filter events by type"
                  className="bg-transparent text-xs font-medium text-[#171512] outline-none"
                >
                  {eventCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'all' ? 'All Events' : formatEventName(cat)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="flex items-center gap-1.5 rounded-lg border border-[#E6DEC8] bg-[#F8F6F1] px-3 py-1.5 text-xs font-semibold tabular-nums text-[#514B42]">
              <Activity size={13} className="text-[#9A7232]" />
              <span>{formatCount(filteredEvents.length)} events</span>
            </div>
          </div>
        </div>

        {filteredEvents.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead>
                <tr className="border-b border-[#EAE3D5] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A8174]">
                  <th className="pb-3">Event</th>
                  <th className="pb-3">Fragrance / Page</th>
                  <th className="pb-3 text-right">Value (₦)</th>
                  <th className="pb-3">Source</th>
                  <th className="pb-3">Device</th>
                  <th className="pb-3 text-right">Time</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F1ECE2] tabular-nums">
                {filteredEvents.map((event, index) => {
                  const Icon = eventIcon(event.event_name)
                  const hasValue =
                    event.value !== undefined &&
                    event.value !== null &&
                    Number(event.value) > 0

                  return (
                    <tr
                      key={`${event.event_name}-${event.created_at}-${index}`}
                      className="transition-colors hover:bg-[#F8F6F1]"
                    >
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E6DEC8] bg-[#F8F6F1] text-[#9A7232]">
                            <Icon size={14} />
                          </div>

                          <span className="text-xs font-semibold text-[#171512]">
                            {formatEventName(event.event_name)}
                          </span>
                        </div>
                      </td>

                      <td className="max-w-[210px] py-3.5 pr-3">
                        <p className="truncate text-xs font-medium text-[#171512]">
                          {event.product_name ||
                            event.category_name ||
                            '—'}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-[#8A8174]">
                          {event.page_path || '/'}
                        </p>
                      </td>

                      <td className="py-3.5 text-right text-xs font-semibold text-[#9A7232]">
                        {hasValue ? formatNGN(event.value) : '—'}
                      </td>

                      <td className="py-3.5 text-xs capitalize text-[#6E665B]">
                        {event.source || 'direct'}
                      </td>

                      <td className="py-3.5 text-xs capitalize text-[#6E665B]">
                        {event.device_type || 'unknown'}
                      </td>

                      <td className="py-3.5 text-right text-[11px] text-[#7D7364]">
                        {event.created_at
                          ? new Date(
                              `${event.created_at.replace(' ', 'T')}Z`
                            ).toLocaleString('en-NG', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState message="No storefront events match the selected filter for this period." />
        )}
      </div>

      {/* Reporting Notes */}
      <div className="rounded-2xl border border-[#E6DEC8] bg-[#FCFBF8] p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6DEC8] bg-[#F8F6F1] text-[#9A7232]">
            <CheckCircle2 size={17} />
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#171512]">
              Naira & Attribution Notes
            </h3>

            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#7D7364]">
              <li>
                All revenue, average order value, and refund totals are displayed
                in Nigerian Naira (₦).
              </li>
              <li>
                Net revenue reflects paid orders minus recorded refunds;
                pending orders and WhatsApp redirects are tracked separately
                from paid purchases.
              </li>
              <li>
                Attributed revenue reflects paid orders linked to a recorded
                visitor session or campaign source.
              </li>
              <li>
                Visitor counts aggregate anonymous sessions without exposing
                customer personal contact details.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminAnalytics