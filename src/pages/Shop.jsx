import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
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
} from 'lucide-react'

import {
  products,
  categories,
  scentFamilies,
  formatPrice,
} from '../data/mockData'

import ProductCard from '../components/ProductCard'

const ITEMS_PER_PAGE = 20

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

export default function Shop({
  onAddToCart,
  onToggleWishlist,
  wishlistIds = [],
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const catalogTopRef = useRef(null)
  const isInitialMountRef = useRef(true)

  const urlCategory = searchParams.get('category') || 'all'
  const urlSearch = searchParams.get('search') || ''

  const [selectedCategory, setSelectedCategory] = useState(urlCategory)
  const [selectedFamily, setSelectedFamily] = useState('All')
  const [selectedConcentration, setSelectedConcentration] = useState('All')
  const [maxPrice, setMaxPrice] = useState(60000)
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [searchQuery, setSearchQuery] = useState(urlSearch)
  const [sortBy, setSortBy] = useState('featured')
  const [currentPage, setCurrentPage] = useState(1)
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)
  const [showBackToTop, setShowBackToTop] = useState(false)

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

  const updateSearch = (val) => {
    setSearchQuery(val)
    setCurrentPage(1)

    const next = new URLSearchParams(searchParams)
    if (!val.trim()) {
      next.delete('search')
    } else {
      next.set('search', val)
    }
    setSearchParams(next, { replace: true })
  }

  const resetAllFilters = () => {
    setSelectedCategory('all')
    setSelectedFamily('All')
    setSelectedConcentration('All')
    setMaxPrice(60000)
    setOnlyInStock(false)
    setSearchQuery('')
    setSortBy('featured')
    setCurrentPage(1)

    setSearchParams({}, { replace: true })
    scrollToCatalogTop('smooth')
  }

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    const list = products.filter((item) => {
      if (selectedCategory && selectedCategory !== 'all') {
        const matchesGender = item.category === selectedCategory
        const matchesFamilySlug = item.scentFamily
          ?.toLowerCase()
          .includes(selectedCategory.toLowerCase())

        if (!matchesGender && !matchesFamilySlug) return false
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

      if (item.price > maxPrice) return false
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
          return a.price - b.price
        case 'price-desc':
          return b.price - a.price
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

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedFamily !== 'All' ? 1 : 0) +
    (selectedConcentration !== 'All' ? 1 : 0) +
    (maxPrice < 60000 ? 1 : 0) +
    (onlyInStock ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0)

  const currentCategoryLabel =
    selectedCategory === 'all'
      ? 'All Fragrances'
      : categories.find((c) => c.slug === selectedCategory)?.name ||
        'Curated Scents'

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

  const FilterControls = () => (
    <div className="space-y-6">
      {/* Collection */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#171512]">
            Collection
          </h3>
          <span className="text-[10px] text-[#A18454]">
            {categories.length + 1} options
          </span>
        </div>

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateCategory('all')}
            className={`flex min-h-[40px] w-full items-center justify-between rounded-sm px-3 py-2 text-left text-[12px] transition-all ${
              selectedCategory === 'all'
                ? 'bg-[#171512] font-medium text-[#E8D5B2]'
                : 'text-[#514A40] hover:bg-[#F0ECE4]'
            }`}
          >
            <span>All Fragrances</span>
            <span className="text-[10px] tabular-nums opacity-75">
              {products.length}
            </span>
          </button>

          {categories.map((cat) => {
            const count = products.filter(
              (p) =>
                p.category === cat.slug ||
                p.scentFamily?.toLowerCase().includes(cat.slug.toLowerCase())
            ).length

            const active = selectedCategory === cat.slug

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateCategory(cat.slug)}
                className={`flex min-h-[40px] w-full items-center justify-between rounded-sm px-3 py-2 text-left text-[12px] transition-all ${
                  active
                    ? 'bg-[#171512] font-medium text-[#E8D5B2]'
                    : 'text-[#514A40] hover:bg-[#F0ECE4]'
                }`}
              >
                <span>{cat.name}</span>
                <span className="text-[10px] tabular-nums opacity-75">
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Scent family */}
      <div className="border-t border-[#E9E2D7] pt-5">
        <h3 className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#171512]">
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
                className={`min-h-[34px] rounded-full border px-3 py-1.5 text-[10.5px] transition-all ${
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

      {/* Concentration */}
      <div className="border-t border-[#E9E2D7] pt-5">
        <h3 className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#171512]">
          Concentration
        </h3>

        <div className="space-y-1.5">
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
                className="flex min-h-[38px] w-full items-center gap-3 py-1 text-left text-[12px] text-[#514A40] transition-colors hover:text-[#A18454]"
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
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#171512]">
            Maximum Price
          </h3>

          <span className="text-[11px] font-semibold tabular-nums text-[#A18454]">
            {formatPrice(maxPrice)}
          </span>
        </div>

        <input
          type="range"
          min={20000}
          max={60000}
          step={2500}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value))
            setCurrentPage(1)
          }}
          aria-label="Maximum price filter"
          className="h-6 w-full cursor-pointer accent-[#171512]"
        />

        <div className="mt-1 flex justify-between text-[10px] tabular-nums text-[#8A8174]">
          <span>{formatPrice(20000)}</span>
          <span>{formatPrice(60000)}</span>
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
          className="flex min-h-[40px] w-full items-center justify-between text-[12px] text-[#171512]"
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

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 border border-[#DCD4C8] bg-[#FCFBF8] py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#514A40] transition-all hover:border-[#171512] hover:bg-[#171512] hover:text-[#E8D5B2]"
        >
          <RotateCcw size={13} />
          Reset All Filters
        </button>
      )}
    </div>
  )

  return (
    <main
      ref={catalogTopRef}
      className="min-h-screen overflow-x-clip bg-[#F8F6F1] text-[#171512]"
    >
      {/* Compact Editorial Shop Header */}
      <section className="relative overflow-hidden border-b border-[#E9E2D7]">
        <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full border border-[#C5A46D]/15" />

        <div className="relative mx-auto max-w-[1440px] px-4 pb-6 pt-6 sm:px-8 sm:pb-11 sm:pt-12 lg:px-14">
          <div className="mb-3.5 flex items-center justify-between gap-3 sm:mb-5">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-[10px] uppercase tracking-[0.17em] text-[#81786D]"
            >
              <Link to="/" className="transition-colors hover:text-[#A18454]">
                Home
              </Link>
              <span className="text-[#C5A46D]">/</span>
              <span className="font-medium text-[#A18454]">Shop</span>
            </nav>

            <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.18em] text-[#A18454] sm:tracking-[0.2em]">
              <Sparkles size={11} />
              <span>Fragrance Wardrobe</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-5">
            <div>
              <p className="mb-1.5 text-[9px] uppercase tracking-[0.26em] text-[#A18454] sm:mb-3 sm:tracking-[0.3em]">
                Discover something unforgettable
              </p>

              <h1 className="font-serif text-[32px] font-normal leading-[1.08] tracking-[-0.03em] sm:text-[46px] lg:text-[54px]">
                {currentCategoryLabel}
                <span className="ml-1.5 italic text-[#B18B50]">.</span>
              </h1>
            </div>

            <p className="max-w-[430px] text-[12px] leading-[1.75] text-[#756C60] sm:text-[13px] sm:leading-[1.9]">
              Rich oud, warm woods, luminous florals, and crisp citrus—curated
              to match your everyday presence.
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
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A18454] transition-colors group-focus-within:text-[#171512] sm:left-3.5"
              />

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => updateSearch(e.target.value)}
                placeholder="Search scents, notes..."
                className="h-10 w-full border border-[#E4DDD1] bg-[#FCFBF8] pl-9 pr-8 text-[16px] text-[#171512] outline-none transition-all placeholder:text-[#9A9185] focus:border-[#B18B50] focus:bg-white sm:h-11 sm:pl-10 sm:pr-9 sm:text-[13px]"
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
              className="inline-flex h-10 shrink-0 items-center gap-1.5 border border-[#171512] bg-[#171512] px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E8D5B2] transition-all active:scale-[0.98] hover:bg-[#B18B50] hover:text-[#171512] sm:h-11 sm:gap-2 sm:px-3.5 lg:hidden"
            >
              <SlidersHorizontal size={13.5} />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C5A46D] px-1 text-[9.5px] font-bold text-[#171512] tabular-nums">
                  {activeFilterCount}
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
                className="h-10 max-w-[106px] appearance-none border border-[#E4DDD1] bg-[#FCFBF8] pl-2.5 pr-7 text-[11px] font-medium text-[#171512] outline-none transition-colors hover:border-[#B18B50] focus:border-[#B18B50] sm:h-11 sm:max-w-none sm:pl-4 sm:pr-8 sm:text-[12px]"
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
              className={`shrink-0 rounded-sm border px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                selectedCategory === 'all'
                  ? 'border-[#B18B50] bg-[#EFE8DC] text-[#171512]'
                  : 'border-[#E6DED2] bg-[#FCFBF8] text-[#6F665B]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.slug
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => updateCategory(cat.slug)}
                  className={`shrink-0 rounded-sm border px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] transition-colors ${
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
                    className={`min-h-[30px] shrink-0 rounded-full border px-3 py-1 text-[10px] tracking-[0.07em] transition-all ${
                      active
                        ? 'border-[#171512] bg-[#171512] font-medium text-[#E8D5B2]'
                        : 'border-transparent text-[#655D52] hover:border-[#E4DDD1] hover:bg-white hover:text-[#171512]'
                    }`}
                  >
                    {family}
                  </button>
                )
              })}
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="hidden shrink-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A18454] transition-colors hover:text-[#171512] sm:inline-flex"
              >
                <RotateCcw size={12} />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Catalog Container */}
      <div className="mx-auto max-w-[1440px] px-3.5 py-5 sm:px-8 sm:py-10 lg:px-14">
        <div className="flex items-start gap-9">
          {/* Desktop Sidebar */}
          <aside
            aria-label="Filter fragrances"
            className="sticky top-[205px] hidden w-[245px] shrink-0 border border-[#E8E1D6] bg-[#FCFBF8] p-5 lg:block"
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#E8E1D6] pb-4">
              <div>
                <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#171512]">
                  Refine Selection
                </h2>
                <p className="mt-1 text-[10px] text-[#8A8174]">
                  Find your signature scent
                </p>
              </div>
              <SlidersHorizontal size={15} className="text-[#A18454]" />
            </div>

            <FilterControls />
          </aside>

          {/* Products Column */}
          <div className="min-w-0 flex-1">
            {/* Results Bar & Active Filter Chips */}
            <div className="mb-4 flex flex-col gap-2.5 sm:mb-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11.5px] text-[#756C60] sm:text-[12px]">
                  {filteredProducts.length === 0 ? (
                    'No fragrances found'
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
                      scents
                    </>
                  )}
                </p>

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A18454] sm:hidden"
                  >
                    <RotateCcw size={11} />
                    Clear ({activeFilterCount})
                  </button>
                )}
              </div>

              {activeFilterCount > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  {selectedCategory !== 'all' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-[#FCFBF8] px-2.5 py-1 text-[10px] text-[#514A40]">
                      {currentCategoryLabel}
                      <button
                        type="button"
                        onClick={() => updateCategory('all')}
                        aria-label="Remove category filter"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  )}

                  {selectedFamily !== 'All' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-[#FCFBF8] px-2.5 py-1 text-[10px] text-[#514A40]">
                      {selectedFamily}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFamily('All')
                          setCurrentPage(1)
                        }}
                        aria-label="Remove scent family filter"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  )}

                  {selectedConcentration !== 'All' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-[#FCFBF8] px-2.5 py-1 text-[10px] text-[#514A40]">
                      {selectedConcentration}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedConcentration('All')
                          setCurrentPage(1)
                        }}
                        aria-label="Remove concentration filter"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  )}

                  {maxPrice < 60000 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-[#FCFBF8] px-2.5 py-1 text-[10px] text-[#514A40]">
                      Up to {formatPrice(maxPrice)}
                      <button
                        type="button"
                        onClick={() => {
                          setMaxPrice(60000)
                          setCurrentPage(1)
                        }}
                        aria-label="Reset maximum price"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  )}

                  {onlyInStock && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-[#FCFBF8] px-2.5 py-1 text-[10px] text-[#514A40]">
                      In Stock
                      <button
                        type="button"
                        onClick={() => {
                          setOnlyInStock(false)
                          setCurrentPage(1)
                        }}
                        aria-label="Remove in-stock filter"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Empty State */}
            {filteredProducts.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="border border-[#E8E1D6] bg-[#FCFBF8] px-5 py-14 text-center sm:px-6 sm:py-20"
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F0ECE4]">
                  <Sparkles
                    size={22}
                    className="text-[#A18454]"
                    strokeWidth={1.5}
                  />
                </div>

                <h2 className="font-serif text-2xl text-[#171512]">
                  Nothing found this time.
                </h2>

                <p className="mx-auto mt-2.5 max-w-[340px] text-[12px] leading-relaxed text-[#756C60]">
                  Try another fragrance name or clear a few filters to explore
                  more scents.
                </p>

                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-6 inline-flex min-h-[44px] items-center gap-2 bg-[#171512] px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#E8D5B2] transition-colors hover:bg-[#B18B50] hover:text-[#171512]"
                >
                  <RotateCcw size={13} />
                  Reset Filters
                </button>
              </motion.div>
            ) : (
              <>
                {/* Product Grid */}
                <motion.div
                  layout
                  className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-6 sm:gap-y-11 md:grid-cols-3"
                >
                  <AnimatePresence mode="popLayout">
                    {paginatedProducts.map((product, index) => (
                      <motion.div
                        key={product.id}
                        layout
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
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
                    <p className="text-[11px] text-[#756C60] tabular-nums">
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
                        className="inline-flex h-9 items-center gap-1 border border-[#E2DACB] bg-[#FCFBF8] px-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] transition-all hover:border-[#171512] disabled:pointer-events-none disabled:opacity-35 sm:h-10 sm:px-3"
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
                              className={`h-9 min-w-9 border px-2.5 text-[11px] font-medium tabular-nums transition-all sm:h-10 sm:min-w-10 sm:px-3 ${
                                safePage === page
                                  ? 'border-[#171512] bg-[#171512] text-[#E8D5B2]'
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
                        className="inline-flex h-9 items-center gap-1 border border-[#E2DACB] bg-[#FCFBF8] px-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] transition-all hover:border-[#171512] disabled:pointer-events-none disabled:opacity-35 sm:h-10 sm:px-3"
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 z-[60] bg-[#11100E]/55 backdrop-blur-[2px] lg:hidden"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Filter fragrances"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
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
                  <p className="mb-0.5 text-[9px] uppercase tracking-[0.2em] text-[#A18454]">
                    Personalise your selection
                  </p>
                  <h2 className="font-serif text-2xl text-[#171512]">
                    Filter Scents
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#756C60] tabular-nums">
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
                  className="flex min-h-[48px] w-full items-center justify-center bg-[#171512] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E8D5B2] transition-colors hover:bg-[#B18B50] hover:text-[#171512]"
                >
                  Show {filteredProducts.length} Results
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
            initial={{ opacity: 0, y: 12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="fixed bottom-5 right-4 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[#C5A46D]/50 bg-[#171512] text-[#E8D5B2] shadow-lg transition-colors hover:bg-[#C5A46D] hover:text-[#171512] sm:bottom-6 sm:right-6 sm:h-11 sm:w-11"
          >
            <ArrowUp size={16} />
          </motion.button>
        )}
      </AnimatePresence>
    </main>
  )
}