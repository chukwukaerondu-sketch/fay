import { useMemo, useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Search,
  Users,
  UserRound,
  ShoppingBag,
  Wallet,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  X,
  ChevronRight,
  Download,
  ArrowUpRight,
  Clock3,
  Package,
  Filter,
  Copy,
  RotateCcw,
} from 'lucide-react'
import { toast } from 'sonner'

import { formatPrice } from '../data/mockData'
import { useAdminAuth } from '../context/AdminAuthContext'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'

const STATUS_LABELS = {
  pending: 'Pending',
  processing: 'Processing',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

const formatDate = (date) => {
  if (!date) return '—'
  const parsed = new Date(date.length === 10 ? `${date}T00:00:00` : date)
  if (Number.isNaN(parsed.getTime())) return '—'

  return parsed.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

const getStatusStyle = (status) => {
  switch (status) {
    case 'Returning':
      return 'border-slate-200 bg-slate-50/90 text-slate-700'
    case 'New':
      return 'border-[#DECAA7] bg-[#F6EFE2] text-[#8B6B3B]'
    case 'Completed':
      return 'border-emerald-200 bg-emerald-50/80 text-emerald-800'
    case 'Processing':
      return 'border-[#DECAA7] bg-[#F6EFE2] text-[#8B6B3B]'
    case 'Pending':
      return 'border-amber-200 bg-amber-50/80 text-amber-800'
    case 'Cancelled':
      return 'border-red-200 bg-red-50/80 text-red-700'
    default:
      return 'border-[#E2DACB] bg-[#F8F6F1] text-[#6E665B]'
  }
}

function normalizeIdentity(name = '', phone = '', address = '') {
  const n = String(name).trim().toLowerCase().replace(/\s+/g, ' ')
  const p = String(phone).replace(/[^\d+]/g, '').toLowerCase()
  const a = String(address).trim().toLowerCase().replace(/\s+/g, ' ')
  return `${n}|${p}|${a}`
}

function AdminCustomer() {
  const prefersReducedMotion = useReducedMotion()
  const { admin } = useAdminAuth()

  const [rawCustomers, setRawCustomers] = useState([])
  const [rawOrders, setRawOrders] = useState([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [showFilters, setShowFilters] = useState(false)
  const [isExportHovered, setIsExportHovered] = useState(false)
  const [isContactHovered, setIsContactHovered] = useState(false)

  const getToken = useCallback(() => {
    if (admin?.token) return admin.token
    try {
      const raw = sessionStorage.getItem('fay_admin_session')
      return raw ? JSON.parse(raw)?.token || null : null
    } catch {
      return null
    }
  }, [admin?.token])

  const loadCustomersAndOrders = useCallback(async () => {
    setLoading(true)
    const token = getToken()
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }

    try {
      const [custRes, ordRes] = await Promise.all([
        fetch(`${API_BASE}/customers`, { headers }),
        fetch(`${API_BASE}/orders`, { headers }),
      ])

      const custJson = await custRes.json().catch(() => null)
      if (!custRes.ok || custJson?.success === false) {
        throw new Error(
          custJson?.message || custJson?.data?.message || 'Unable to load customers.'
        )
      }

      setRawCustomers(
        Array.isArray(custJson?.data?.customers) ? custJson.data.customers : []
      )

      if (ordRes.ok) {
        const ordJson = await ordRes.json().catch(() => null)
        if (ordJson?.success && Array.isArray(ordJson?.data?.orders)) {
          setRawOrders(ordJson.data.orders)
        }
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load customer records.')
    } finally {
      setLoading(false)
    }
  }, [getToken])

  useEffect(() => {
    loadCustomersAndOrders()
  }, [loadCustomersAndOrders])

  useEffect(() => {
    if (!selectedCustomer) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedCustomer(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedCustomer])

  const customerList = useMemo(() => {
    return rawCustomers.map((customer) => {
      const totalOrders = Number(customer.orderCount ?? customer.order_count ?? 0)
      const totalSpent = Number(customer.totalSpent ?? customer.total_spent ?? 0)
      const status = totalOrders > 1 ? 'Returning' : 'New'
      const identity = normalizeIdentity(
        customer.name,
        customer.phone,
        customer.address
      )

      const matchedOrders = rawOrders
        .filter(
          (ord) =>
            normalizeIdentity(ord.customerName, ord.phone, ord.address) ===
            identity
        )
        .map((ord) => {
          const stKey = String(ord.status || 'pending').toLowerCase()
          const itemNames = Array.isArray(ord.items)
            ? ord.items.map(
                (i) => `${i.name}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`
              )
            : []
          return {
            id: `#${ord.number || ord.id}`,
            date: ord.createdAt ? String(ord.createdAt).slice(0, 10) : '',
            status: STATUS_LABELS[stKey] || 'Processing',
            items: itemNames.length > 0 ? itemNames : ['Fragrance Order'],
            amount: Number(ord.total) || 0,
          }
        })

      const latestOrderDate =
        matchedOrders[0]?.date ||
        (customer.updatedAt ? String(customer.updatedAt).slice(0, 10) : '')

      return {
        ...customer,
        email: customer.email || '',
        address: customer.address || '—',
        status,
        joinedAt: customer.createdAt ? String(customer.createdAt).slice(0, 10) : '',
        lastOrderDate: latestOrderDate,
        orders: matchedOrders,
        totalOrders,
        totalSpent,
      }
    })
  }, [rawCustomers, rawOrders])

  const filteredCustomers = useMemo(() => {
    const query = search.toLowerCase().trim()

    return customerList.filter((customer) => {
      const matchesSearch =
        !query ||
        String(customer.name || '').toLowerCase().includes(query) ||
        String(customer.email || '').toLowerCase().includes(query) ||
        String(customer.phone || '').toLowerCase().includes(query) ||
        String(customer.address || '').toLowerCase().includes(query) ||
        String(customer.id || '').toLowerCase().includes(query)

      const matchesFilter = filter === 'All' || customer.status === filter

      return matchesSearch && matchesFilter
    })
  }, [customerList, search, filter])

  const totalRevenue = useMemo(
    () => customerList.reduce((sum, customer) => sum + customer.totalSpent, 0),
    [customerList]
  )

  const returningCustomers = useMemo(
    () => customerList.filter((customer) => customer.totalOrders > 1).length,
    [customerList]
  )

  const newCustomers = useMemo(
    () => customerList.filter((customer) => customer.totalOrders <= 1).length,
    [customerList]
  )

  const totalOrders = useMemo(
    () => customerList.reduce((sum, customer) => sum + customer.totalOrders, 0),
    [customerList]
  )

  const formatCustomerPrice = (amount) => {
    if (typeof formatPrice === 'function') {
      return formatPrice(amount)
    }
    return `₦${Number(amount || 0).toLocaleString('en-NG')}`
  }

  const exportCustomers = () => {
    const headers = [
      'Customer ID',
      'Name',
      'Phone',
      'Delivery Address',
      'Total Orders',
      'Total Spent',
      'Joined',
      'Last Order',
    ]

    const rows = filteredCustomers.map((customer) => [
      customer.id,
      customer.name,
      customer.phone,
      customer.address,
      customer.totalOrders,
      customer.totalSpent,
      customer.joinedAt,
      customer.lastOrderDate,
    ])

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n')

    const blob = new Blob([`\uFEFF${csv}`], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'fays-parfique-customers.csv'
    link.click()

    URL.revokeObjectURL(url)
    toast.success(`Exported ${filteredCustomers.length} customer records.`)
  }

  const copyPhone = async (phone) => {
    try {
      await navigator.clipboard.writeText(phone)
      toast.success('Phone number copied.')
    } catch {
      toast.error('Unable to copy phone number.')
    }
  }

  const hasActiveFilters = Boolean(search.trim()) || filter !== 'All'

  const stats = [
    {
      label: 'Total Customers',
      value: loading ? '—' : customerList.length,
      icon: Users,
      note: 'Unique name + phone + address',
    },
    {
      label: 'Returning Customers',
      value: loading ? '—' : returningCustomers,
      icon: UserRound,
      note: 'More than one order',
    },
    {
      label: 'Customer Revenue',
      value: loading ? '—' : formatCustomerPrice(totalRevenue),
      icon: Wallet,
      note: 'Combined customer spend',
    },
    {
      label: 'Total Orders',
      value: loading ? '—' : totalOrders,
      icon: ShoppingBag,
      note: 'Across processed customers',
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
            Customers<span className="italic text-[#B18B50]">.</span>
          </h2>

          <p className="mt-1.5 text-[12px] text-[#6E665B] sm:text-[12.5px]">
            Recorded automatically when an order moves from Pending to Processing, keyed by name, phone, and delivery address.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCustomers}
          onMouseEnter={() => setIsExportHovered(true)}
          onMouseLeave={() => setIsExportHovered(false)}
          onFocus={() => setIsExportHovered(true)}
          onBlur={() => setIsExportHovered(false)}
          style={{
            backgroundColor: isExportHovered ? '#B18B50' : '#171512',
            color: isExportHovered ? '#171512' : '#E8D5B2',
          }}
          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-sm px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 sm:min-h-[42px] sm:w-auto"
        >
          <Download
            size={15}
            strokeWidth={2}
            style={{ color: isExportHovered ? '#171512' : '#E8D5B2' }}
          />
          <span style={{ color: isExportHovered ? '#171512' : '#E8D5B2' }}>
            Export Customers
          </span>
        </button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon

          return (
            <motion.div
              key={stat.label}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="min-w-0 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-3.5 transition-colors hover:border-[#C9B38C] sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#7A7165] sm:text-[10.5px] sm:tracking-[0.14em]">
                  {stat.label}
                </p>

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-[#E6DEC9] bg-[#F4EFE4] text-[#9A7A48] sm:h-9 sm:w-9">
                  <Icon size={15} strokeWidth={1.7} />
                </div>
              </div>

              <p className="mt-3 truncate font-serif text-[20px] font-normal tabular-nums text-[#171512] sm:mt-4 sm:text-[26px]">
                {stat.value}
              </p>

              <p className="mt-2 truncate border-t border-[#F0ECE4] pt-2 text-[10px] text-[#8E8375] sm:mt-3 sm:pt-2.5 sm:text-[10.5px]">
                {stat.note}
              </p>
            </motion.div>
          )
        })}
      </div>

      {/* Customer Overview & Average Spend */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-3">
        <div className="flex min-w-0 flex-col justify-between rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-4 sm:p-6 xl:col-span-2">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48]">
                  Retention Breakdown
                </p>
                <h3 className="mt-1 font-serif text-lg font-normal text-[#171512] sm:text-xl">
                  Customer Overview
                </h3>
              </div>

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#E6DEC9] bg-[#F4EFE4] text-[#9A7A48]">
                <Users size={16} strokeWidth={1.7} />
              </div>
            </div>

            <div className="mt-5 sm:mt-6">
              <div className="mb-2 flex items-center justify-between text-[11.5px]">
                <span className="text-[#5C5347]">Returning customers</span>
                <span className="font-semibold tabular-nums text-[#171512]">
                  {returningCustomers} / {customerList.length}
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-[#EFEAE0]">
                <div
                  className="h-full rounded-full bg-[#9A7A48] transition-all duration-300"
                  style={{
                    width: `${
                      customerList.length
                        ? (returningCustomers / customerList.length) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-4">
            <div className="rounded-sm border border-[#EAE4DA] bg-[#F8F6F1] p-3.5 sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7165]">
                New Customers
              </p>
              <p className="mt-1.5 font-serif text-2xl font-normal tabular-nums text-[#171512]">
                {newCustomers}
              </p>
            </div>

            <div className="rounded-sm border border-[#EAE4DA] bg-[#F8F6F1] p-3.5 sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7165]">
                Returning Customers
              </p>
              <p className="mt-1.5 font-serif text-2xl font-normal tabular-nums text-[#171512]">
                {returningCustomers}
              </p>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-between rounded-sm border border-[#26221C] bg-[#171512] p-5 text-[#F8F6F1] sm:p-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-[#C5A46D]/35 bg-[#211F1B] text-[#E8D5B2]">
              <Wallet size={18} strokeWidth={1.7} />
            </div>

            <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A99A83]">
              Average Customer Spend
            </p>

            <p className="mt-1.5 font-serif text-2xl font-normal tabular-nums text-[#E8D5B2] sm:text-3xl">
              {formatCustomerPrice(
                customerList.length
                  ? Math.round(totalRevenue / customerList.length)
                  : 0
              )}
            </p>
          </div>

          <p className="mt-5 border-t border-white/[0.08] pt-4 text-[11.5px] leading-relaxed text-[#9C9284]">
            Average total spend per recorded customer across processed orders.
          </p>
        </div>
      </div>

      {/* Customer Directory */}
      <div className="min-w-0 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8]">
        <div className="flex flex-col gap-3.5 border-b border-[#EAE4DA] p-4 sm:gap-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48]">
              Customer Directory
            </p>
            <h3 className="mt-1 font-serif text-lg font-normal text-[#171512] sm:text-xl">
              All Customers
            </h3>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative sm:w-72">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8375]"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone or address..."
                aria-label="Search customers"
                className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] pl-9 pr-3 text-base text-[#171512] placeholder-[#9C907E] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:h-10 sm:text-[11.5px]"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFilters((prev) => !prev)}
                aria-expanded={showFilters}
                className={`inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-sm border px-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors sm:h-10 sm:flex-initial ${
                  showFilters || filter !== 'All'
                    ? 'border-[#B18B50] bg-[#F4EFE4] text-[#171512]'
                    : 'border-[#E2DACB] bg-[#F8F6F1] text-[#6E665B] hover:border-[#B18B50] hover:text-[#171512]'
                }`}
              >
                <Filter size={13} />
                <span>{filter === 'All' ? 'Filter' : filter}</span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setFilter('All')
                  }}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1 rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E665B] transition-colors hover:border-[#B18B50] hover:text-[#171512] sm:h-10"
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.18 }}
              className="overflow-hidden border-b border-[#EAE4DA] bg-[#FBF9F5]"
            >
              <div className="flex flex-wrap items-center gap-1.5 px-4 py-3 sm:px-5">
                {['All', 'New', 'Returning'].map((item) => {
                  const active = filter === item
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setFilter(item)}
                      className={`min-h-[32px] rounded-full border px-3.5 py-1 text-[10px] font-medium transition-colors ${
                        active
                          ? 'border-[#171512] bg-[#171512] text-[#E8D5B2]'
                          : 'border-[#E4DDD0] bg-[#FCFBF8] text-[#6E665B] hover:border-[#B18B50] hover:text-[#171512]'
                      }`}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Stacked Customer Cards (< md) */}
        <div className="divide-y divide-[#EAE4DA] md:hidden">
          {loading ? (
            <div className="px-4 py-14 text-center text-[12px] text-[#6E665B]">
              Loading customers...
            </div>
          ) : filteredCustomers.length > 0 ? (
            filteredCustomers.map((customer) => (
              <div key={customer.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DECAA7]/60 bg-[#F4EFE4] text-[10.5px] font-semibold text-[#8B6B3B]">
                      {getInitials(customer.name)}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-serif text-[15.5px] font-normal text-[#171512]">
                        {customer.name}
                      </p>
                      <p className="truncate text-[11px] text-[#6E665B]">
                        {customer.phone}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[9.5px] font-medium ${getStatusStyle(
                      customer.status
                    )}`}
                  >
                    {customer.status}
                  </span>
                </div>

                <p className="truncate text-[11px] text-[#6E665B]">
                  {customer.address}
                </p>

                <div className="flex items-center justify-between gap-2 rounded-sm border border-[#EFEAE0] bg-[#F8F6F1] px-3 py-2 text-[11.5px]">
                  <span className="tabular-nums text-[#5C5347]">
                    {customer.totalOrders}{' '}
                    {customer.totalOrders === 1 ? 'order' : 'orders'} ·{' '}
                    {formatDate(customer.joinedAt)}
                  </span>
                  <span className="font-semibold tabular-nums text-[#171512]">
                    {formatCustomerPrice(customer.totalSpent)}
                  </span>
                </div>

                <div className="flex justify-end pt-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(customer)}
                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-sm border border-[#E2DACB] bg-[#FCFBF8] px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#171512] transition-colors hover:border-[#B18B50]"
                  >
                    <span>View</span>
                    <ChevronRight size={13} className="text-[#9A7A48]" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="px-4 py-14 text-center">
              <Search size={24} className="mx-auto text-[#C8B99F]" />
              <p className="mt-3 font-serif text-lg text-[#171512]">
                No customers found
              </p>
              <p className="mt-1 text-[11.5px] text-[#6E665B]">
                Try a different search or filter.
              </p>
            </div>
          )}
        </div>

        {/* Desktop Table (md and up) */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[850px] text-left">
            <thead>
              <tr className="border-b border-[#EFEAE0] bg-[#F8F6F1] text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#8E8375]">
                <th className="px-6 py-3.5">Customer</th>
                <th className="px-6 py-3.5">Phone & Address</th>
                <th className="px-6 py-3.5">Orders</th>
                <th className="px-6 py-3.5">Total Spent</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Joined</th>
                <th className="px-6 py-3.5 text-right">Details</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F2EDE4]">
              {loading ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-6 py-16 text-center text-[12px] text-[#6E665B]"
                  >
                    Loading customers...
                  </td>
                </tr>
              ) : filteredCustomers.length > 0 ? (
                filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="transition-colors hover:bg-[#FAF8F3]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DECAA7]/60 bg-[#F4EFE4] text-[10.5px] font-semibold text-[#8B6B3B]">
                          {getInitials(customer.name)}
                        </div>

                        <div className="min-w-0">
                          <p className="text-[12.5px] font-semibold text-[#171512]">
                            {customer.name}
                          </p>
                          <p className="mt-0.5 text-[10.5px] tabular-nums text-[#8E8375]">
                            Customer #{customer.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-[12px] font-medium tabular-nums text-[#171512]">
                        {customer.phone}
                      </p>
                      <p className="mt-0.5 max-w-[240px] truncate text-[11px] text-[#8E8375]">
                        {customer.address}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-[12px] font-medium tabular-nums text-[#171512]">
                      {customer.totalOrders}
                    </td>

                    <td className="px-6 py-4 text-[12px] font-semibold tabular-nums text-[#171512]">
                      {formatCustomerPrice(customer.totalSpent)}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-medium ${getStatusStyle(
                          customer.status
                        )}`}
                      >
                        {customer.status}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-[11px] text-[#8E8375]">
                      {formatDate(customer.joinedAt)}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(customer)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#171512] transition-colors hover:border-[#B18B50]"
                      >
                        <span>View</span>
                        <ChevronRight size={13} className="text-[#9A7A48]" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-6 py-16 text-center">
                    <Search size={24} className="mx-auto text-[#C8B99F]" />
                    <p className="mt-3 font-serif text-lg text-[#171512]">
                      No customers found
                    </p>
                    <p className="mt-1 text-[11.5px] text-[#6E665B]">
                      Try a different search or filter.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#EAE4DA] bg-[#FBF9F5] px-4 py-3.5 sm:px-6">
          <p className="text-[10.5px] tabular-nums text-[#8E8375]">
            Showing {filteredCustomers.length} of {customerList.length} customers
          </p>
        </div>
      </div>

      {/* Customer Details Drawer */}
      <AnimatePresence>
        {selectedCustomer && (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
              onClick={() => setSelectedCustomer(null)}
              aria-label="Close customer details backdrop"
              className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-[1px]"
            />

            <motion.aside
              initial={prefersReducedMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '100%' }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', damping: 28, stiffness: 260 }
              }
              className="fixed inset-y-0 right-0 z-[101] flex w-full max-w-xl flex-col overflow-hidden border-l border-[#E6DFD1] bg-[#F8F6F1] text-[#171512] shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-[#EAE4DA] bg-[#FCFBF8] px-4 py-4 sm:px-6 sm:py-5">
                <div>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    Customer Profile
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl font-normal text-[#171512]">
                    Customer Details
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  aria-label="Close customer details"
                  className="flex h-10 w-10 items-center justify-center rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] text-[#5C5347] transition-colors hover:border-[#B18B50] hover:text-[#171512]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-6">
                {/* Profile Card */}
                <div className="rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-4 sm:p-5">
                  <div className="flex items-center gap-3.5 sm:gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm border border-[#DECAA7]/70 bg-[#F4EFE4] font-serif text-lg font-normal text-[#8B6B3B] sm:h-16 sm:w-16 sm:text-xl">
                      {getInitials(selectedCustomer.name)}
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate font-serif text-lg font-normal text-[#171512] sm:text-xl">
                        {selectedCustomer.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] tabular-nums text-[#8E8375]">
                        Customer #{selectedCustomer.id}
                      </p>

                      <span
                        className={`mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-[9.5px] font-medium ${getStatusStyle(
                          selectedCustomer.status
                        )}`}
                      >
                        {selectedCustomer.status} Customer
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-sm border border-[#EAE4DA] bg-[#F8F6F1] p-3.5 sm:p-4">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7165]">
                        Total Orders
                      </p>
                      <p className="mt-1.5 font-serif text-2xl font-normal tabular-nums text-[#171512]">
                        {selectedCustomer.totalOrders}
                      </p>
                    </div>

                    <div className="rounded-sm border border-[#EAE4DA] bg-[#F8F6F1] p-3.5 sm:p-4">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7165]">
                        Total Spent
                      </p>
                      <p className="mt-1.5 truncate font-serif text-xl font-normal tabular-nums text-[#171512] sm:text-2xl">
                        {formatCustomerPrice(selectedCustomer.totalSpent)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-4 sm:p-5">
                  <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                    Contact Information
                  </h3>

                  <div className="mt-4 space-y-4">
                    {selectedCustomer.email && (
                      <div className="flex items-start gap-3">
                        <Mail size={16} className="mt-0.5 shrink-0 text-[#9A7A48]" />
                        <div className="min-w-0">
                          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#8E8375]">
                            Email Address
                          </p>
                          <p className="mt-0.5 break-all text-[12px] text-[#171512]">
                            {selectedCustomer.email}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <Phone size={16} className="mt-0.5 shrink-0 text-[#9A7A48]" />
                        <div>
                          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#8E8375]">
                            Phone Number
                          </p>
                          <p className="mt-0.5 text-[12px] tabular-nums text-[#171512]">
                            {selectedCustomer.phone}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => copyPhone(selectedCustomer.phone)}
                        title="Copy phone number"
                        aria-label="Copy phone number"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#E2DACB] bg-[#F8F6F1] text-[#5C5347] transition-colors hover:border-[#B18B50] hover:text-[#171512]"
                      >
                        <Copy size={14} />
                      </button>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin size={16} className="mt-0.5 shrink-0 text-[#9A7A48]" />
                      <div>
                        <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#8E8375]">
                          Delivery Address
                        </p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-[#5C5347]">
                          {selectedCustomer.address}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Activity Timeline */}
                <div className="rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-4 sm:p-5">
                  <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                    Customer Activity
                  </h3>

                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div className="flex items-start gap-2.5">
                      <CalendarDays size={16} className="mt-0.5 shrink-0 text-[#9A7A48]" />
                      <div>
                        <p className="text-[10px] text-[#8E8375]">Joined</p>
                        <p className="mt-0.5 text-[12px] font-medium text-[#171512]">
                          {formatDate(selectedCustomer.joinedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Clock3 size={16} className="mt-0.5 shrink-0 text-[#9A7A48]" />
                      <div>
                        <p className="text-[10px] text-[#8E8375]">Last Order</p>
                        <p className="mt-0.5 text-[12px] font-medium text-[#171512]">
                          {formatDate(selectedCustomer.lastOrderDate)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Order History */}
                <div className="overflow-hidden rounded-sm border border-[#E6DFD1] bg-[#FCFBF8]">
                  <div className="flex items-center justify-between border-b border-[#EAE4DA] p-4 sm:p-5">
                    <div>
                      <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                        Order History
                      </h3>
                      <p className="mt-0.5 text-[11px] tabular-nums text-[#6E665B]">
                        {selectedCustomer.orders.length} matched orders
                      </p>
                    </div>

                    <ShoppingBag size={17} className="text-[#9A7A48]" />
                  </div>

                  {selectedCustomer.orders.length > 0 ? (
                    <div className="divide-y divide-[#EAE4DA]">
                      {selectedCustomer.orders.map((order) => (
                        <div key={order.id} className="p-4 sm:p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-[12.5px] font-semibold tabular-nums text-[#171512]">
                                {order.id}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#8E8375]">
                                {formatDate(order.date)}
                              </p>
                            </div>

                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[9.5px] font-medium ${getStatusStyle(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
                          </div>

                          <div className="mt-3 flex items-start gap-2">
                            <Package size={14} className="mt-0.5 shrink-0 text-[#9A7A48]" />
                            <p className="text-[11.5px] leading-relaxed text-[#5C5347]">
                              {order.items.join(', ')}
                            </p>
                          </div>

                          <div className="mt-3.5 flex items-center justify-between border-t border-[#F0ECE4] pt-3">
                            <span className="text-[11px] text-[#8E8375]">
                              Order Total
                            </span>
                            <span className="text-[12px] font-semibold tabular-nums text-[#171512]">
                              {formatCustomerPrice(order.amount)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-[12px] text-[#8E8375]">
                      No orders recorded yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="shrink-0 border-t border-[#EAE4DA] bg-[#FCFBF8] p-4 sm:p-5">
                <a
                  href={`https://wa.me/${String(selectedCustomer.phone || '').replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  onMouseEnter={() => setIsContactHovered(true)}
                  onMouseLeave={() => setIsContactHovered(false)}
                  onFocus={() => setIsContactHovered(true)}
                  onBlur={() => setIsContactHovered(false)}
                  style={{
                    backgroundColor: isContactHovered ? '#B18B50' : '#171512',
                    color: isContactHovered ? '#171512' : '#E8D5B2',
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-sm px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200"
                >
                  <Phone
                    size={15}
                    style={{ color: isContactHovered ? '#171512' : '#E8D5B2' }}
                  />
                  <span style={{ color: isContactHovered ? '#171512' : '#E8D5B2' }}>
                    Contact Customer
                  </span>
                  <ArrowUpRight
                    size={15}
                    style={{ color: isContactHovered ? '#171512' : '#E8D5B2' }}
                  />
                </a>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

export default AdminCustomer