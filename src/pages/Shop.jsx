import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  RotateCcw,
  Check,
  ArrowUp,
  Filter,
} from 'lucide-react'

import ProductCard from '../components/Productcard'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'
const ITEMS_PER_PAGE = 20
const DEFAULT_MAX_PRICE = 60000

const formatPrice = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)

const sortOptions = [
  { value: 'featured', label: 'Featured' },
  { value: 'bestselling', label: 'Bestselling' },
  { value: 'newest', label: 'New Arrivals' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
]

const concentrations = [
  'All',
  'Extrait de Parfum',
  'Eau de Parfum',
  'Eau de Toilette',
]

function ProductSkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden border border-[#E8E1D6] bg-[#FCFBF8] p-2.5 sm:p-3.5"
    >
      <div className="aspect-[4/5] w-full animate-pulse bg-[#EFEAE0]" />
      <div className="mt-3 space-y-2">
        <div className="h-2.5 w-1/3 animate-pulse rounded-xs bg-[#EFEAE0]" />
        <div className="h-4 w-4/5 animate-pulse rounded-xs bg-[#E8E1D4]" />
        <div className="flex items-center justify-between pt-1">
          <div className="h-3.5 w-1/3 animate-pulse rounded-xs bg-[#EFEAE0]" />
          <div className="h-7 w-16 animate-pulse rounded-xs bg-[#E8E1D4]" />
        </div>
      </div>
    </div>
  )
}

export default function Shop({
  onAddToCart,
  onToggleWishlist,
  wishlistIds = [],
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const catalogTopRef = useRef(null)
  const isInitialMountRef = useRef(true)
  const prefersReducedMotion = useReducedMotion()

  const urlCategory = searchParams.get('category') || 'all'
  const urlSearch = searchParams.get('search') || ''

  const [catalogProducts, setCatalogProducts] = useState([])
  const [catalogCategories, setCatalogCategories] = useState([])
  const [loadingCatalog, setLoadingCatalog] = useState(true)

  const [selectedCategory, setSelectedCategory] = useState(urlCategory)
  const [selectedFamily, setSelectedFamily] = useState('All')
  const [selectedConcentration, setSelectedConcentration] = useState('All')
  const [maxPrice, setMaxPrice] = useState(DEFAULT_MAX_PRICE)
  const [priceCeiling, setPriceCeiling] = useState(DEFAULT_MAX_PRICE)
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [searchQuery, setSearchQuery] = useState(urlSearch)
  const [sortBy, setSortBy] = useState('featured')
  const [currentPage, setCurrentPage] = useState(1)
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)
  const [showBackToTop, setShowBackToTop] = useState(false)

  useEffect(() => {
    let active = true

    const loadStorefrontData = async () => {
      setLoadingCatalog(true)
      try {
        const [prodRes, catRes] = await Promise.all([
          fetch(`${API_BASE}/products`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
          }),
          fetch(`${API_BASE}/categories`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
          }),
        ])

        const prodJson = await prodRes.json().catch(() => null)
        if (
          active &&
          prodRes.ok &&
          prodJson?.success &&
          Array.isArray(prodJson?.data?.products)
        ) {
          const liveProducts = prodJson.data.products.map((item) => ({
            ...item,
            price: Number(item.price) || 0,
            oldPrice:
              item.oldPrice !== null && item.oldPrice !== undefined
                ? Number(item.oldPrice)
                : null,
            rating: Number(item.rating) || 0,
            reviewCount: Number(item.reviewCount) || 0,
            notes: Array.isArray(item.notes) ? item.notes : [],
          }))

          setCatalogProducts(liveProducts)

          const highestPrice = liveProducts.reduce(
            (max, p) => Math.max(max, Number(p.price) || 0),
            DEFAULT_MAX_PRICE
          )
          const roundedCeiling = Math.ceil(highestPrice / 5000) * 5000
          setPriceCeiling(roundedCeiling)
          setMaxPrice(roundedCeiling)
        } else if (active) {
          setCatalogProducts([])
        }

        if (catRes.ok) {
          const catJson = await catRes.json().catch(() => null)
          if (
            active &&
            catJson?.success &&
            Array.isArray(catJson?.data?.categories)
          ) {
            const filteredCats = catJson.data.categories.filter(
              (c) => c?.slug && c.slug !== 'uncategorized'
            )
            setCatalogCategories(filteredCats)
          }
        }
      } catch {
        if (active) {
          setCatalogProducts([])
          setCatalogCategories([])
        }
      } finally {
        if (active) {
          setLoadingCatalog(false)
        }
      }
    }

    loadStorefrontData()

    return () => {
      active = false
    }
  }, [])

  const scentFamilies = useMemo(() => {
    const familySet = new Set(['All'])
    catalogProducts.forEach((p) => {
      if (p.scentFamily && String(p.scentFamily).trim()) {
        familySet.add(String(p.scentFamily).trim())
      }
    })
    return Array.from(familySet)
  }, [catalogProducts])

  const scrollToCatalogTop = useCallback((behavior = 'smooth') => {
    const target = catalogTopRef.current

    if (!target) {
      window.scrollTo({ top: 0, behavior })
      return
    }

    const headerOffset = window.innerWidth >= 1024 ? 104 : 84
    const y =
      target.getBoundingClientRect().top + window.scrollY - headerOffset

    window.scrollTo({
      top: Math.max(0, y),
      behavior,
    })
  }, [])

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all')
    setSearchQuery(searchParams.get('search') || '')
    setCurrentPage(1)
  }, [searchParams])

  useEffect(() => {
    if (!mobileFilterOpen) return
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMobileFilterOpen(false)
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [mobileFilterOpen])

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 650)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false
      return
    }

    scrollToCatalogTop('smooth')
  }, [
    selectedCategory,
    selectedFamily,
    selectedConcentration,
    maxPrice,
    onlyInStock,
    sortBy,
    currentPage,
    scrollToCatalogTop,
  ])

  const updateCategory = (slug) => {
    setSelectedCategory(slug)
    setCurrentPage(1)

    const next = new URLSearchParams(searchParams)
    if (slug === 'all') {
      next.delete('category')
    } else {
      next.set('category', slug)
    }
    setSearchParams(next, { replace: true })
  }

  const updateSearch = useCallback(
    (val) => {
      setSearchQuery(val)
      setCurrentPage(1)

      const next = new URLSearchParams(searchParams)
      if (!val.trim()) {
        next.delete('search')
      } else {
        next.set('search', val)
      }
      setSearchParams(next, { replace: true })
    },
    [searchParams, setSearchParams]
  )

  const resetAllFilters = () => {
    setSelectedCategory('all')
    setSelectedFamily('All')
    setSelectedConcentration('All')
    setMaxPrice(priceCeiling)
    setOnlyInStock(false)
    setSearchQuery('')
    setSortBy('featured')
    setCurrentPage(1)

    setSearchParams({}, { replace: true })
    scrollToCatalogTop('smooth')
  }

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    const list = catalogProducts.filter((item) => {
      if (selectedCategory && selectedCategory !== 'all') {
        const normalizedSlug = selectedCategory.toLowerCase()
        const matchesCategory =
          item.category?.toLowerCase() === normalizedSlug
        const matchesFamilySlug = item.scentFamily
          ?.toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .includes(normalizedSlug)

        if (!matchesCategory && !matchesFamilySlug) return false
      }

      if (selectedFamily !== 'All' && item.scentFamily !== selectedFamily) {
        return false
      }

      if (
        selectedConcentration !== 'All' &&
        item.concentration !== selectedConcentration
      ) {
        return false
      }

      if (Number(item.price) > maxPrice) return false
      if (onlyInStock && item.inStock === false) return false

      if (q) {
        const haystack = [
          item.name,
          item.brand,
          item.scentFamily,
          item.concentration,
          item.description,
          ...(item.notes || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        if (!haystack.includes(q)) return false
      }

      return true
    })

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'bestselling':
          return (
            Number(b.bestseller) - Number(a.bestseller) ||
            (b.rating || 0) - (a.rating || 0)
          )
        case 'newest':
          return Number(b.isNew) - Number(a.isNew) || b.id - a.id
        case 'price-asc':
          return (Number(a.price) || 0) - (Number(b.price) || 0)
        case 'price-desc':
          return (Number(b.price) || 0) - (Number(a.price) || 0)
        case 'rating':
          return (
            (b.rating || 0) - (a.rating || 0) ||
            (b.reviewCount || 0) - (a.reviewCount || 0)
          )
        default:
          return Number(b.featured) - Number(a.featured) || a.id - b.id
      }
    })
  }, [
    catalogProducts,
    selectedCategory,
    selectedFamily,
    selectedConcentration,
    maxPrice,
    onlyInStock,
    searchQuery,
    sortBy,
  ])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  )

  const safePage = Math.min(currentPage, totalPages)
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE

  const paginatedProducts = filteredProducts.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  )

  const currentCategoryLabel =
    selectedCategory === 'all'
      ? 'All Fragrances'
      : catalogCategories.find((c) => c.slug === selectedCategory)?.name ||
        selectedCategory

  const trimmedSearch = searchQuery.trim()
  const hasSearch = Boolean(trimmedSearch)

  const activeFilters = useMemo(() => {
    const chips = []

    if (selectedCategory !== 'all') {
      chips.push({
        id: 'category',
        group: 'Collection',
        value: currentCategoryLabel,
        onRemove: () => updateCategory('all'),
        removeLabel: 'Remove collection filter',
      })
    }

    if (selectedFamily !== 'All') {
      chips.push({
        id: 'family',
        group: 'Scent Family',
        value: selectedFamily,
        onRemove: () => {
          setSelectedFamily('All')
          setCurrentPage(1)
        },
        removeLabel: 'Remove scent family filter',
      })
    }

    if (selectedConcentration !== 'All') {
      chips.push({
        id: 'concentration',
        group: 'Concentration',
        value: selectedConcentration,
        onRemove: () => {
          setSelectedConcentration('All')
          setCurrentPage(1)
        },
        removeLabel: 'Remove concentration filter',
      })
    }

    if (maxPrice < priceCeiling) {
      chips.push({
        id: 'price',
        group: 'Max Price',
        value: formatPrice(maxPrice),
        onRemove: () => {
          setMaxPrice(priceCeiling)
          setCurrentPage(1)
        },
        removeLabel: 'Reset maximum price filter',
      })
    }

    if (onlyInStock) {
      chips.push({
        id: 'stock',
        group: 'Availability',
        value: 'In Stock',
        onRemove: () => {
          setOnlyInStock(false)
          setCurrentPage(1)
        },
        removeLabel: 'Remove availability filter',
      })
    }

    return chips
  }, [
    selectedCategory,
    currentCategoryLabel,
    selectedFamily,
    selectedConcentration,
    maxPrice,
    priceCeiling,
    onlyInStock,
  ])

  const activeFilterCount = activeFilters.length
  const totalActiveCriteriaCount = activeFilterCount + (hasSearch ? 1 : 0)

  const goToPage = (page) => {
    const clamped = Math.max(1, Math.min(page, totalPages))
    setCurrentPage(clamped)
  }

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }

    const pages = [1]
    if (safePage > 3) pages.push('...')

    for (
      let p = Math.max(2, safePage - 1);
      p <= Math.min(totalPages - 1, safePage + 1);
      p++
    ) {
      pages.push(p)
    }

    if (safePage < totalPages - 2) pages.push('...')
    pages.push(totalPages)

    return pages
  }, [totalPages, safePage])

  const priceMin = Math.min(20000, priceCeiling)
  const priceStep = priceCeiling > 100000 ? 5000 : 2500

  const FilterControls = () => (
    <div className="space-y-6">
      {/* Collection */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#171512]">
            Collection
          </h3>
          <span className="text-[10.5px] font-medium text-[#9A7A48] tabular-nums">
            {catalogCategories.length + 1}
          </span>
        </div>

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateCategory('all')}
            className={`flex min-h-[40px] w-full items-center justify-between rounded-sm px-3 py-2 text-left text-[12.5px] transition-all ${
              selectedCategory === 'all'
                ? 'bg-[#171512] font-medium text-[#E8D5B2] shadow-xs'
                : 'text-[#514A40] hover:bg-[#F0ECE4]'
            }`}
          >
            <span>All Fragrances</span>
            <span className="text-[11px] tabular-nums opacity-75">
              {loadingCatalog ? '…' : catalogProducts.length}
            </span>
          </button>

          {catalogCategories.map((cat) => {
            const count = catalogProducts.filter(
              (p) =>
                p.category?.toLowerCase() === cat.slug?.toLowerCase() ||
                p.scentFamily
                  ?.toLowerCase()
                  .includes(String(cat.slug || '').toLowerCase())
            ).length

            const active = selectedCategory === cat.slug

            return (
              <button
                key={cat.id || cat.slug}
                type="button"
                onClick={() => updateCategory(cat.slug)}
                className={`flex min-h-[40px] w-full items-center justify-between rounded-sm px-3 py-2 text-left text-[12.5px] transition-all ${
                  active
                    ? 'bg-[#171512] font-medium text-[#E8D5B2] shadow-xs'
                    : 'text-[#514A40] hover:bg-[#F0ECE4]'
                }`}
              >
                <span>{cat.name}</span>
                <span className="text-[11px] tabular-nums opacity-75">
                  {loadingCatalog ? '…' : count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Scent family */}
      {scentFamilies.length > 1 && (
        <div className="border-t border-[#E9E2D7] pt-5">
          <h3 className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#171512]">
            Scent Family
          </h3>

          <div className="flex flex-wrap gap-2">
            {scentFamilies.map((family) => {
              const active = selectedFamily === family

              return (
                <button
                  key={family}
                  type="button"
                  onClick={() => {
                    setSelectedFamily(family)
                    setCurrentPage(1)
                  }}
                  className={`min-h-[34px] rounded-full border px-3 py-1.5 text-[11px] transition-all ${
                    active
                      ? 'border-[#171512] bg-[#171512] font-medium text-[#E8D5B2]'
                      : 'border-[#E4DDD1] bg-[#FCFBF8] text-[#5C5347] hover:border-[#B18B50] hover:text-[#171512]'
                  }`}
                >
                  {family}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Concentration */}
      <div className="border-t border-[#E9E2D7] pt-5">
        <h3 className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#171512]">
          Concentration
        </h3>

        <div className="space-y-1">
          {concentrations.map((item) => {
            const active = selectedConcentration === item

            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setSelectedConcentration(item)
                  setCurrentPage(1)
                }}
                className="flex min-h-[38px] w-full items-center gap-3 py-1 text-left text-[12.5px] text-[#514A40] transition-colors hover:text-[#171512]"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border transition-all ${
                    active
                      ? 'border-[#171512] bg-[#171512] text-[#E8D5B2]'
                      : 'border-[#D5CBB9] bg-white'
                  }`}
                >
                  {active && <Check size={10} />}
                </span>

                <span className={active ? 'font-medium text-[#171512]' : ''}>
                  {item}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Price */}
      <div className="border-t border-[#E9E2D7] pt-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#171512]">
            Maximum Price
          </h3>

          <span className="rounded-sm bg-[#F3EDE2] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#8F703F]">
            {formatPrice(maxPrice)}
          </span>
        </div>

        <input
          type="range"
          min={priceMin}
          max={priceCeiling}
          step={priceStep}
          value={Math.min(maxPrice, priceCeiling)}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value))
            setCurrentPage(1)
          }}
          aria-label="Maximum price filter"
          className="h-6 w-full cursor-pointer accent-[#171512]"
        />

        <div className="mt-1 flex justify-between text-[10.5px] tabular-nums text-[#8A8174]">
          <span>{formatPrice(priceMin)}</span>
          <span>{formatPrice(priceCeiling)}</span>
        </div>
      </div>

      {/* Stock */}
      <div className="border-t border-[#E9E2D7] pt-5">
        <button
          type="button"
          onClick={() => {
            setOnlyInStock((prev) => !prev)
            setCurrentPage(1)
          }}
          className="flex min-h-[40px] w-full items-center justify-between text-[12.5px] text-[#171512]"
        >
          <span>Only show available scents</span>

          <span
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
              onlyInStock ? 'bg-[#171512]' : 'bg-[#D8D0C3]'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                onlyInStock ? 'translate-x-4' : 'translate-x-1'
              }`}
            />
          </span>
        </button>
      </div>

      {totalActiveCriteriaCount > 0 && (
        <button
          type="button"
          onClick={resetAllFilters}
          style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-opacity hover:opacity-90"
        >
          <RotateCcw size={13} />
          <span>Reset All ({totalActiveCriteriaCount})</span>
        </button>
      )}
    </div>
  )

  return (
    <main
      ref={catalogTopRef}
      className="min-h-screen overflow-x-clip bg-[#F8F6F1] font-sans text-[#171512] antialiased"
    >
      {/* Compact Editorial Shop Header */}
      <section className="relative overflow-hidden border-b border-[#E9E2D7] bg-[#FCFBF8]">
        <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border border-[#C5A46D]/20" />
        <div className="pointer-events-none absolute left-1/3 top-0 h-56 w-56 -translate-y-1/2 rounded-full bg-[#C5A46D]/[0.06] blur-2xl" />

        <div className="relative mx-auto max-w-[1440px] px-4 pb-6 pt-6 sm:px-8 sm:pb-10 sm:pt-11 lg:px-14">
          <div className="mb-3.5 flex items-center justify-between gap-3 sm:mb-5">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#7D7468]"
            >
              <Link to="/" className="transition-colors hover:text-[#9A7A48]">
                Home
              </Link>
              <span className="text-[#B18B50]">/</span>
              <span className="font-semibold text-[#9A7A48]">Shop</span>
            </nav>

            <div className="flex items-center gap-1.5 rounded-full border border-[#E6DEC8] bg-[#F5F0E6] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#8F703F]">
              <Sparkles size={11} />
              <span>Fragrance Wardrobe</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-6">
            <div>
              <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-[#9A7A48] sm:mb-2.5">
                Discover something unforgettable
              </p>

              <h1 className="font-serif text-[34px] font-normal leading-[1.06] tracking-[-0.025em] text-[#171512] sm:text-[46px] lg:text-[54px]">
                {currentCategoryLabel}
                <span className="ml-1 italic text-[#B18B50]">.</span>
              </h1>
            </div>

            <p className="max-w-[430px] text-[13px] leading-relaxed text-[#6E665B] sm:text-[13.5px]">
              Rich oud, warm woods, luminous florals, and crisp citrus—curated
              for everyday wear at fair prices with swift delivery.
            </p>
          </div>
        </div>
      </section>

      {/* Sticky Search & Filter Toolbar */}
      <div className="sticky top-[68px] z-30 border-b border-[#E8E1D6] bg-[#F8F6F1]/95 shadow-[0_6px_22px_-16px_rgba(0,0,0,0.25)] backdrop-blur-xl sm:top-[84px] lg:top-[98px]">
        <div className="mx-auto max-w-[1440px] space-y-2.5 px-3.5 py-2.5 sm:space-y-3 sm:px-8 sm:py-3 lg:px-14">
          {/* Primary Row: Search + Mobile Filters + Sort */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="group relative min-w-0 flex-1">
              <Search
                size={15}
                strokeWidth={1.7}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9A7A48] transition-colors group-focus-within:text-[#171512] sm:left-3.5"
              />

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => updateSearch(e.target.value)}
                placeholder="Search scents, notes, or moods..."
                aria-label="Search scents or notes"
                className="h-10 w-full border border-[#E4DDD1] bg-[#FCFBF8] pl-9 pr-8 text-[16px] text-[#171512] outline-none transition-all placeholder:text-[#968D80] focus:border-[#B18B50] focus:bg-white sm:h-11 sm:pl-10 sm:pr-9 sm:text-[13px]"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => updateSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#8A8174] transition-colors hover:bg-[#F0ECE4] hover:text-[#171512]"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Mobile Filter Trigger */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 border border-[#171512] px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] transition-all active:scale-[0.98] hover:opacity-90 sm:h-11 sm:gap-2 sm:px-3.5 lg:hidden"
            >
              <SlidersHorizontal size={13.5} />
              <span>Filters</span>
              {totalActiveCriteriaCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C5A46D] px-1 text-[10px] font-bold text-[#171512] tabular-nums">
                  {totalActiveCriteriaCount}
                </span>
              )}
            </button>

            {/* Sort Dropdown */}
            <div className="relative shrink-0">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value)
                  setCurrentPage(1)
                }}
                aria-label="Sort fragrances"
                className="h-10 max-w-[116px] appearance-none border border-[#E4DDD1] bg-[#FCFBF8] pl-2.5 pr-7 text-[11.5px] font-medium text-[#171512] outline-none transition-colors hover:border-[#B18B50] focus:border-[#B18B50] sm:h-11 sm:max-w-none sm:pl-4 sm:pr-8 sm:text-[12.5px]"
              >
                {sortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={13}
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#756C60] sm:right-2.5"
              />
            </div>
          </div>

          {/* Mobile Collection Quick-Switch Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden">
            <button
              type="button"
              onClick={() => updateCategory('all')}
              className={`shrink-0 rounded-sm border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                selectedCategory === 'all'
                  ? 'border-[#B18B50] bg-[#EFE8DC] text-[#171512]'
                  : 'border-[#E6DED2] bg-[#FCFBF8] text-[#6F665B]'
              }`}
            >
              All
            </button>
            {catalogCategories.map((cat) => {
              const active = selectedCategory === cat.slug
              return (
                <button
                  key={cat.id || cat.slug}
                  type="button"
                  onClick={() => updateCategory(cat.slug)}
                  className={`shrink-0 rounded-sm border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                    active
                      ? 'border-[#B18B50] bg-[#EFE8DC] text-[#171512]'
                      : 'border-[#E6DED2] bg-[#FCFBF8] text-[#6F665B]'
                  }`}
                >
                  {cat.name}
                </button>
              )
            })}
          </div>

          {/* Scent Family Quick Chips */}
          {scentFamilies.length > 1 && (
            <div className="flex items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Scent families"
                className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {scentFamilies.map((family) => {
                  const active = selectedFamily === family

                  return (
                    <button
                      key={family}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setSelectedFamily(family)
                        setCurrentPage(1)
                      }}
                      className={`relative min-h-[32px] shrink-0 rounded-full border px-3.5 py-1 text-[11px] tracking-[0.04em] transition-colors ${
                        active
                          ? 'border-[#171512] font-medium text-[#E8D5B2]'
                          : 'border-transparent text-[#5E564B] hover:border-[#E4DDD1] hover:bg-white hover:text-[#171512]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="activeShopFamilyPill"
                          transition={{
                            type: 'spring',
                            stiffness: 440,
                            damping: 34,
                          }}
                          className="absolute inset-0 rounded-full bg-[#171512]"
                        />
                      )}
                      <span className="relative z-10">{family}</span>
                    </button>
                  )
                })}
              </div>

              {totalActiveCriteriaCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="hidden shrink-0 items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#9A7A48] transition-colors hover:text-[#171512] sm:inline-flex"
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Catalog Container */}
      <div className="mx-auto max-w-[1440px] px-3.5 py-5 sm:px-8 sm:py-10 lg:px-14">
        <div className="flex items-start gap-9">
          {/* Desktop Sticky & Scrollable Sidebar */}
          <aside
            aria-label="Filter fragrances"
            className="sticky top-[208px] hidden max-h-[calc(100vh-14rem)] w-[252px] shrink-0 overflow-y-auto overscroll-contain border border-[#E8E1D6] bg-[#FCFBF8] p-5 shadow-[0_10px_28px_rgba(23,21,18,0.025)] [scrollbar-width:thin] lg:block"
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#E8E1D6] pb-4">
              <div>
                <h2 className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#171512]">
                  Refine Selection
                </h2>
                <p className="mt-1 text-[11px] text-[#7D7468]">
                  Find your signature scent
                </p>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E6DEC8] bg-[#F5F0E6] text-[#9A7A48]">
                <SlidersHorizontal size={14} />
              </span>
            </div>

            <FilterControls />
          </aside>

          {/* Products Column */}
          <div className="min-w-0 flex-1">
            {/* Results Count Summary */}
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] text-[#6E665B]" aria-live="polite">
                {loadingCatalog ? (
                  <span className="inline-flex items-center gap-2 font-medium text-[#171512]">
                    <span className="h-2 w-2 animate-ping rounded-full bg-[#B18B50]" />
                    <span>Curating fragrances...</span>
                  </span>
                ) : filteredProducts.length === 0 ? (
                  <span className="font-medium text-[#171512]">
                    No fragrances match your current selection
                  </span>
                ) : (
                  <>
                    Showing{' '}
                    <span className="font-semibold text-[#171512] tabular-nums">
                      {startIndex + 1}–
                      {Math.min(
                        startIndex + ITEMS_PER_PAGE,
                        filteredProducts.length
                      )}
                    </span>{' '}
                    of{' '}
                    <span className="font-semibold text-[#171512] tabular-nums">
                      {filteredProducts.length}
                    </span>{' '}
                    {filteredProducts.length === 1 ? 'fragrance' : 'fragrances'}
                  </>
                )}
              </p>

              <p className="hidden text-[11px] text-[#8A8174] sm:block">
                Sorted by{' '}
                <span className="font-medium text-[#514A40]">
                  {sortOptions.find((s) => s.value === sortBy)?.label ||
                    'Featured'}
                </span>
              </p>
            </div>

            {/* Banner Showing Active Filters & Always Displaying Search */}
            <AnimatePresence initial={false}>
              {(activeFilterCount > 0 || hasSearch) && (
                <motion.div
                  key="active-filters-banner"
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, y: -8, scale: 0.99 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? undefined
                      : { opacity: 0, y: -6, scale: 0.99 }
                  }
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  role="region"
                  aria-label="Active filters and search"
                  className="relative mb-6 overflow-hidden border border-[#E2D6C1] bg-gradient-to-r from-[#FCFBF8] via-[#FAF6EE] to-[#FCFBF8] p-3.5 shadow-[0_10px_26px_rgba(23,21,18,0.035)] sm:p-4"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1 bg-[#B18B50]"
                  />

                  <div className="flex flex-col gap-3 pl-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="mr-1 inline-flex items-center gap-2 border-r border-[#E4DDD1] pr-3">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#171512] text-[#E8D5B2]">
                          <Filter size={11} />
                        </span>
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#171512]">
                          Active Selection
                        </span>
                        <span className="rounded-full bg-[#EFE5D2] px-2 py-0.5 text-[10px] font-bold text-[#8A6A38] tabular-nums">
                          {totalActiveCriteriaCount}
                        </span>
                      </div>

                      <span
                        className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-full border py-1 pl-3 pr-1.5 text-[11px] shadow-[0_2px_8px_rgba(23,21,18,0.03)] transition-colors ${
                          hasSearch
                            ? 'border-[#C5A46D] bg-[#FBF7EE] text-[#171512]'
                            : 'border-[#E6DEC8] bg-[#F5F0E6]/80 text-[#7D7468]'
                        }`}
                      >
                        <Search size={11} className="text-[#9A7A48]" />
                        <span className="text-[10px] font-medium text-[#7D7468]">
                          Search:
                        </span>
                        <span className="font-semibold text-[#171512]">
                          {hasSearch ? `“${trimmedSearch}”` : 'All scents'}
                        </span>
                        {hasSearch && (
                          <button
                            type="button"
                            onClick={() => updateSearch('')}
                            aria-label="Clear search query filter"
                            className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#EFE5D2] text-[#514A40] transition-colors hover:bg-[#171512] hover:text-[#E8D5B2]"
                          >
                            <X size={11} />
                          </button>
                        )}
                      </span>

                      <AnimatePresence mode="popLayout">
                        {activeFilters.map((chip) => (
                          <motion.span
                            key={chip.id}
                            layout
                            initial={
                              prefersReducedMotion
                                ? false
                                : { opacity: 0, scale: 0.92 }
                            }
                            animate={{ opacity: 1, scale: 1 }}
                            exit={
                              prefersReducedMotion
                                ? undefined
                                : { opacity: 0, scale: 0.9 }
                            }
                            transition={{ duration: 0.16 }}
                            className="group inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-[#DDD1BC] bg-white py-1 pl-3 pr-1.5 text-[11px] text-[#171512] shadow-[0_2px_8px_rgba(23,21,18,0.03)] transition-colors hover:border-[#B18B50]"
                          >
                            <span className="text-[10px] font-medium text-[#8A7D6B]">
                              {chip.group}:
                            </span>
                            <span className="font-semibold text-[#171512]">
                              {chip.value}
                            </span>
                            <button
                              type="button"
                              onClick={chip.onRemove}
                              aria-label={chip.removeLabel}
                              className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#F5F0E6] text-[#514A40] transition-colors hover:bg-[#171512] hover:text-[#E8D5B2]"
                            >
                              <X size={11} />
                            </button>
                          </motion.span>
                        ))}
                      </AnimatePresence>
                    </div>

                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="inline-flex min-h-[32px] shrink-0 items-center justify-center gap-1.5 self-start rounded-sm border border-[#D8CBB4] bg-[#F5F0E6] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#514A40] transition-all hover:border-[#171512] hover:bg-[#171512] hover:text-[#E8D5B2] sm:self-center"
                    >
                      <RotateCcw size={11} />
                      <span>Clear All</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Loading State / Empty State / Product Grid */}
            {loadingCatalog ? (
              <div
                role="status"
                aria-busy="true"
                aria-label="Loading fragrances"
                className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-6 sm:gap-y-11 md:grid-cols-3"
              >
                {Array.from({ length: 6 }).map((_, idx) => (
                  <ProductSkeletonCard key={idx} />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="border border-[#E8E1D6] bg-[#FCFBF8] px-5 py-14 text-center sm:px-6 sm:py-20"
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#E6DEC8] bg-[#F5F0E6]">
                  <Sparkles
                    size={22}
                    className="text-[#9A7A48]"
                    strokeWidth={1.5}
                  />
                </div>

                <h2 className="font-serif text-2xl text-[#171512]">
                  Nothing found this time.
                </h2>

                <p className="mx-auto mt-2.5 max-w-[350px] text-[13px] leading-relaxed text-[#6E665B]">
                  Try another fragrance name or clear a few filters to explore
                  more scents.
                </p>

                <button
                  type="button"
                  onClick={resetAllFilters}
                  style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
                  className="mt-6 inline-flex min-h-[44px] items-center gap-2 px-6 py-3 text-[10.5px] font-semibold uppercase tracking-[0.17em] transition-opacity hover:opacity-90"
                >
                  <RotateCcw size={13} />
                  <span>Reset Filters</span>
                </button>
              </motion.div>
            ) : (
              <>
                {/* Product Grid */}
                <motion.div
                  layout={!prefersReducedMotion}
                  className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-6 sm:gap-y-11 md:grid-cols-3"
                >
                  <AnimatePresence mode="popLayout">
                    {paginatedProducts.map((product, index) => (
                      <motion.div
                        key={product.id}
                        layout={!prefersReducedMotion}
                        initial={
                          prefersReducedMotion ? false : { opacity: 0, y: 14 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        exit={
                          prefersReducedMotion ? undefined : { opacity: 0, y: 10 }
                        }
                        transition={{
                          duration: 0.3,
                          delay: index < 8 ? index * 0.03 : 0,
                        }}
                      >
                        <ProductCard
                          product={product}
                          onAddToCart={onAddToCart}
                          onToggleWishlist={onToggleWishlist}
                          isWishlisted={wishlistIds.includes(product.id)}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav
                    aria-label="Catalog pagination"
                    className="mt-11 flex flex-col items-center justify-between gap-4 border-t border-[#E8E1D6] pt-6 sm:mt-14 sm:flex-row sm:gap-5 sm:pt-8"
                  >
                    <p className="text-[11.5px] text-[#6E665B] tabular-nums">
                      Page{' '}
                      <span className="font-semibold text-[#171512]">
                        {safePage}
                      </span>{' '}
                      of{' '}
                      <span className="font-semibold text-[#171512]">
                        {totalPages}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => goToPage(safePage - 1)}
                        disabled={safePage === 1}
                        aria-label="Previous page"
                        className="inline-flex h-9 items-center gap-1 border border-[#E2DACB] bg-[#FCFBF8] px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] transition-all hover:border-[#171512] disabled:pointer-events-none disabled:opacity-35 sm:h-10 sm:px-3"
                      >
                        <ChevronLeft size={14} />
                        <span>Prev</span>
                      </button>

                      <div className="flex items-center gap-1">
                        {pageNumbers.map((page, idx) =>
                          page === '...' ? (
                            <span
                              key={`dots-${idx}`}
                              className="px-1.5 text-[12px] text-[#8A8174]"
                            >
                              …
                            </span>
                          ) : (
                            <button
                              key={page}
                              type="button"
                              onClick={() => goToPage(page)}
                              aria-label={`Page ${page}`}
                              aria-current={
                                safePage === page ? 'page' : undefined
                              }
                              style={
                                safePage === page
                                  ? { backgroundColor: '#171512', color: '#E8D5B2' }
                                  : undefined
                              }
                              className={`h-9 min-w-9 border px-2.5 text-[11.5px] font-medium tabular-nums transition-all sm:h-10 sm:min-w-10 sm:px-3 ${
                                safePage === page
                                  ? 'border-[#171512]'
                                  : 'border-[#E2DACB] bg-[#FCFBF8] text-[#514A40] hover:border-[#171512]'
                              }`}
                            >
                              {page}
                            </button>
                          )
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => goToPage(safePage + 1)}
                        disabled={safePage === totalPages}
                        aria-label="Next page"
                        className="inline-flex h-9 items-center gap-1 border border-[#E2DACB] bg-[#FCFBF8] px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] transition-all hover:border-[#171512] disabled:pointer-events-none disabled:opacity-35 sm:h-10 sm:px-3"
                      >
                        <span>Next</span>
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <>
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 z-[60] bg-[#11100E]/55 backdrop-blur-[2px] lg:hidden"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Filter fragrances"
              initial={prefersReducedMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '100%' }}
              transition={{
                type: 'spring',
                damping: 30,
                stiffness: 320,
              }}
              className="fixed inset-y-0 right-0 z-[70] flex w-[90%] max-w-[380px] flex-col bg-[#F8F6F1] shadow-2xl lg:hidden"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[#E8E1D6] bg-[#FCFBF8] px-5 py-4">
                <div>
                  <p className="mb-0.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    Personalise your selection
                  </p>
                  <h2 className="font-serif text-2xl text-[#171512]">
                    Filter Scents
                  </h2>
                  <p className="mt-0.5 text-[11.5px] text-[#6E665B] tabular-nums">
                    {filteredProducts.length} matching fragrances
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  aria-label="Close filters"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5DDD0] bg-[#F8F6F1] text-[#171512] transition-colors hover:bg-[#171512] hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Drawer Scrollable Filters */}
              <div className="flex-1 overflow-y-auto px-5 py-5">
                <FilterControls />
              </div>

              {/* Drawer Footer */}
              <div className="border-t border-[#E8E1D6] bg-[#FCFBF8] p-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileFilterOpen(false)
                    scrollToCatalogTop('smooth')
                  }}
                  style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
                  className="flex min-h-[48px] w-full items-center justify-center text-[10.5px] font-semibold uppercase tracking-[0.2em] transition-opacity hover:opacity-90"
                >
                  <span>Show {filteredProducts.length} Results</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Back to Top */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={
              prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.9 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, y: 12, scale: 0.9 }
            }
            transition={{ duration: 0.2 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
            className="fixed bottom-5 right-4 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[#C5A46D]/50 shadow-lg transition-transform hover:-translate-y-0.5 sm:bottom-6 sm:right-6 sm:h-11 sm:w-11"
          >
            <ArrowUp size={16} />
          </motion.button>
        )}
      </AnimatePresence>
    </main>
  )
}