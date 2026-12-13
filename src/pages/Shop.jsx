import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'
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
  ArrowRight,
  CornerDownLeft,
  AlertCircle,
} from 'lucide-react'

import ProductCard from '../components/Productcard'
import { formatPrice } from '../utils/formatPrice'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'
const ITEMS_PER_PAGE = 20
const DEFAULT_MAX_PRICE = 300000
const REQUEST_TIMEOUT_MS = 20000
const SUGGESTION_LIMIT = 6
const SUGGESTION_LIST_ID = 'shop-search-suggestions'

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

async function fetchJson(url, signal) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) throw new Error(`Request failed (${response.status})`)

  const json = await response.json()
  if (!json?.success) throw new Error('Unsuccessful API response')
  return json.data
}

function normalizeProduct(item) {
  return {
    ...item,
    price: Number(item.price) || 0,
    oldPrice: item.oldPrice == null ? null : Number(item.oldPrice),
    rating: Number(item.rating) || 0,
    reviewCount: Number(item.reviewCount) || 0,
    scentFamily: String(item.scentFamily || item.fragranceFamily || '').trim(),
    concentration: String(item.concentration || '').trim(),
    notes: Array.isArray(item.notes) ? item.notes : [],
    categories: Array.isArray(item.categories) ? item.categories : [],
  }
}

function matchesProductCategory(item, slug) {
  if (!slug || slug === 'all') return true
  const normalizedSlug = String(slug).toLowerCase()

  const matches = (value) =>
    String(value || '').toLowerCase() === normalizedSlug

  if (item.categories.some(matches) || matches(item.category)) return true

  return item.scentFamily
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .includes(normalizedSlug)
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function HighlightMatch({ text, query }) {
  const cleanText = String(text || '')
  const cleanQuery = String(query || '').trim()
  if (!cleanQuery || !cleanText) return cleanText

  const parts = cleanText.split(
    new RegExp(`(${escapeRegExp(cleanQuery)})`, 'ig')
  )
  return parts.map((part, idx) =>
    part.toLowerCase() === cleanQuery.toLowerCase() ? (
      <mark
        key={idx}
        className="rounded-xs bg-[#E8D5B2]/80 px-0.5 font-semibold text-[#171512]"
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  )
}

function tokenize(query) {
  return query.toLowerCase().split(/\s+/).filter(Boolean)
}

function scoreProductMatch(product, tokens, rawLower) {
  const name = String(product.name || '').toLowerCase()
  const brand = String(product.brand || '').toLowerCase()
  const scentFamily = product.scentFamily.toLowerCase()
  const category = String(product.category || '').toLowerCase()
  const categoriesList = product.categories.join(' ').toLowerCase()
  const concentration = product.concentration.toLowerCase()
  const description = String(product.description || '').toLowerCase()
  const notesText = product.notes.join(' ').toLowerCase()
  const searchable = `${name} ${brand} ${scentFamily} ${category} ${categoriesList} ${concentration} ${notesText} ${description}`

  if (!tokens.every((token) => searchable.includes(token))) {
    return { score: 0, matchedNote: null }
  }

  let score = 10
  if (name === rawLower) score += 120
  else if (name.startsWith(rawLower)) score += 85
  else if (name.includes(rawLower)) score += 55

  if (brand.startsWith(rawLower)) score += 35
  else if (brand.includes(rawLower)) score += 20

  if (scentFamily.includes(rawLower)) score += 30
  if (category.includes(rawLower) || categoriesList.includes(rawLower))
    score += 18
  if (concentration.includes(rawLower)) score += 12

  const matchedNote =
    product.notes.find((note) =>
      tokens.some((token) => String(note).toLowerCase().includes(token))
    ) || null

  if (matchedNote) score += 28
  if (product.inStock !== false) score += 8
  if (product.bestseller) score += 4

  return { score, matchedNote }
}

function compareProducts(a, b, sortBy) {
  switch (sortBy) {
    case 'bestselling':
      return (
        Number(Boolean(b.bestseller)) - Number(Boolean(a.bestseller)) ||
        b.rating - a.rating
      )
    case 'newest':
      return (
        Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)) || b.id - a.id
      )
    case 'price-asc':
      return a.price - b.price
    case 'price-desc':
      return b.price - a.price
    case 'rating':
      return b.rating - a.rating || b.reviewCount - a.reviewCount
    default:
      return (
        Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
        a.id - b.id
      )
  }
}

function getPriceRange(products) {
  if (!products.length) {
    return { min: 0, max: DEFAULT_MAX_PRICE, step: 5000 }
  }

  let lowest = Infinity
  let highest = 0
  for (const { price } of products) {
    lowest = Math.min(lowest, price)
    highest = Math.max(highest, price)
  }

  const step = highest > 100000 ? 5000 : 500
  return {
    min: Math.floor(lowest / step) * step,
    max: Math.ceil(highest / step) * step,
    step,
  }
}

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
  const navigate = useNavigate()
  const catalogTopRef = useRef(null)
  const searchWrapperRef = useRef(null)
  const searchInputRef = useRef(null)
  const drawerRef = useRef(null)
  const prefersReducedMotion = useReducedMotion()

  const urlCategory = searchParams.get('category') || 'all'
  const urlSearch = searchParams.get('search') || ''

  // The router can apply URL updates a moment late, so writes build on this ref
  // to avoid one quick change (collection, then search) overwriting another.
  const paramsRef = useRef(searchParams)
  useEffect(() => {
    paramsRef.current = searchParams
  }, [searchParams])

  const [catalogProducts, setCatalogProducts] = useState([])
  const [catalogCategories, setCatalogCategories] = useState([])
  const [loadingCatalog, setLoadingCatalog] = useState(true)
  const [catalogError, setCatalogError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [selectedCategory, setSelectedCategory] = useState(urlCategory)
  const [selectedFamily, setSelectedFamily] = useState('All')
  const [selectedConcentration, setSelectedConcentration] = useState('All')
  // null means "no price limit"
  const [priceLimit, setPriceLimit] = useState(null)
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [searchQuery, setSearchQuery] = useState(urlSearch)
  const [searchOpen, setSearchOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [isSearchBtnHovered, setIsSearchBtnHovered] = useState(false)
  const [sortBy, setSortBy] = useState('featured')
  const [currentPage, setCurrentPage] = useState(1)
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)
  const [showBackToTop, setShowBackToTop] = useState(false)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    const loadStorefrontData = async () => {
      setLoadingCatalog(true)
      setCatalogError(false)

      // Categories are optional: the shop still works without them.
      const categoriesRequest = fetchJson(
        `${API_BASE}/categories`,
        controller.signal
      ).catch(() => null)

      try {
        const [productData, categoryData] = await Promise.all([
          fetchJson(`${API_BASE}/products`, controller.signal),
          categoriesRequest,
        ])
        if (!active) return

        if (!Array.isArray(productData?.products)) {
          throw new Error('Invalid product data')
        }

        setCatalogProducts(
          productData.products.filter(Boolean).map(normalizeProduct)
        )
        setCatalogCategories(
          Array.isArray(categoryData?.categories)
            ? categoryData.categories.filter(
                (c) => c?.slug && c.slug !== 'uncategorized'
              )
            : []
        )
      } catch {
        if (active) setCatalogError(true)
      } finally {
        clearTimeout(timeout)
        if (active) setLoadingCatalog(false)
      }
    }

    loadStorefrontData()

    return () => {
      active = false
      clearTimeout(timeout)
      controller.abort()
    }
  }, [reloadKey])

  const priceRange = useMemo(
    () => getPriceRange(catalogProducts),
    [catalogProducts]
  )
  const maxPrice = priceLimit ?? priceRange.max
  const hasPriceLimit = priceLimit !== null && priceLimit < priceRange.max

  const popularSearches = useMemo(() => {
    const counts = new Map()
    catalogProducts.forEach((item) => {
      if (item.inStock === false) return
      if (item.scentFamily) {
        counts.set(item.scentFamily, (counts.get(item.scentFamily) || 0) + 2)
      }
      item.notes.slice(0, 3).forEach((note) => {
        const clean = String(note || '').trim()
        if (clean) counts.set(clean, (counts.get(clean) || 0) + 1)
      })
    })

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([term]) => term)
  }, [catalogProducts])

  const scentFamilies = useMemo(() => {
    const familySet = new Set(['All'])
    catalogProducts.forEach((p) => {
      if (p.scentFamily) familySet.add(p.scentFamily)
    })
    return Array.from(familySet)
  }, [catalogProducts])

  const categoryCounts = useMemo(
    () =>
      new Map(
        catalogCategories.map((cat) => [
          cat.slug,
          catalogProducts.filter((p) => matchesProductCategory(p, cat.slug))
            .length,
        ])
      ),
    [catalogCategories, catalogProducts]
  )

  const trimmedSearch = searchQuery.trim()
  const hasSearch = Boolean(trimmedSearch)

  // Text search results, shared by the autocomplete panel and the grid.
  const searchMatches = useMemo(() => {
    if (!trimmedSearch) return null

    const rawLower = trimmedSearch.toLowerCase()
    const tokens = tokenize(trimmedSearch)
    const matches = new Map()

    for (const product of catalogProducts) {
      const result = scoreProductMatch(product, tokens, rawLower)
      if (result.score > 0) matches.set(product, result)
    }

    return matches
  }, [catalogProducts, trimmedSearch])

  const suggestions = useMemo(
    () =>
      searchMatches
        ? Array.from(searchMatches, ([product, result]) => ({
            product,
            ...result,
          }))
            .sort((a, b) => b.score - a.score)
            .slice(0, SUGGESTION_LIMIT)
        : [],
    [searchMatches]
  )
  const totalMatches = searchMatches?.size ?? 0

  const filteredProducts = useMemo(() => {
    const list = catalogProducts.filter(
      (item) =>
        matchesProductCategory(item, selectedCategory) &&
        (selectedFamily === 'All' || item.scentFamily === selectedFamily) &&
        (selectedConcentration === 'All' ||
          item.concentration === selectedConcentration) &&
        item.price <= maxPrice &&
        !(onlyInStock && item.inStock === false) &&
        (!searchMatches || searchMatches.has(item))
    )

    return list.sort((a, b) => {
      if (searchMatches && sortBy === 'featured') {
        const difference =
          searchMatches.get(b).score - searchMatches.get(a).score
        if (difference) return difference
      }
      return compareProducts(a, b, sortBy)
    })
  }, [
    catalogProducts,
    selectedCategory,
    selectedFamily,
    selectedConcentration,
    maxPrice,
    onlyInStock,
    searchMatches,
    sortBy,
  ])

  const scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth'

  const scrollToCatalogTop = useCallback(() => {
    const target = catalogTopRef.current
    if (!target) return

    const headerOffset = window.innerWidth >= 1024 ? 104 : 84
    const y = target.getBoundingClientRect().top + window.scrollY - headerOffset

    window.scrollTo({ top: Math.max(0, y), behavior: scrollBehavior })
  }, [scrollBehavior])

  useEffect(() => {
    setSelectedCategory(urlCategory)
    setSearchQuery(urlSearch)
    setActiveIndex(-1)
    setCurrentPage(1)
  }, [urlCategory, urlSearch])

  useEffect(() => {
    const handlePointerDownOutside = (e) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target)
      ) {
        setSearchOpen(false)
        setActiveIndex(-1)
      }
    }

    document.addEventListener('pointerdown', handlePointerDownOutside)
    return () =>
      document.removeEventListener('pointerdown', handlePointerDownOutside)
  }, [])

  // Mobile drawer: lock page scroll, manage focus, close on Escape or resize.
  useEffect(() => {
    if (!mobileFilterOpen) return

    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    drawerRef.current?.focus({ preventScroll: true })

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileFilterOpen(false)
        return
      }
      if (event.key !== 'Tab' || !drawerRef.current) return

      const focusable = drawerRef.current.querySelectorAll(
        'button:not([disabled]), input:not([disabled])'
      )
      if (!focusable.length) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const current = document.activeElement

      if (
        event.shiftKey &&
        (current === first || current === drawerRef.current)
      ) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && current === last) {
        event.preventDefault()
        first.focus()
      }
    }

    const desktopQuery = window.matchMedia?.('(min-width: 1024px)')
    const handleDesktop = (event) => {
      if (event.matches) setMobileFilterOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    desktopQuery?.addEventListener('change', handleDesktop)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      desktopQuery?.removeEventListener('change', handleDesktop)
      previousFocus?.focus?.({ preventScroll: true })
    }
  }, [mobileFilterOpen])

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 650)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Every filter change returns to page 1. Scrolling is triggered by the
  // action itself, so loading data or dragging the slider never moves the page.
  const applyFilter = (setter, value) => {
    setter(value)
    setCurrentPage(1)
    scrollToCatalogTop()
  }

  const writeParams = (mutate) => {
    const next = new URLSearchParams(paramsRef.current)
    mutate(next)
    paramsRef.current = next
    setSearchParams(next, { replace: true })
  }

  const updateCategory = (slug) => {
    applyFilter(setSelectedCategory, slug)

    writeParams((params) => {
      if (slug === 'all') params.delete('category')
      else params.set('category', slug)
    })
  }

  const updateSearch = (value) => {
    setSearchQuery(value)
    setActiveIndex(-1)
    setCurrentPage(1)

    writeParams((params) => {
      if (value.trim()) params.set('search', value)
      else params.delete('search')
    })
  }

  const closeSearch = () => {
    setSearchOpen(false)
    setActiveIndex(-1)
  }

  const openProductSuggestion = (product) => {
    closeSearch()
    navigate(
      product.slug
        ? `/product/${product.id}/${product.slug}`
        : `/product/${product.id}`
    )
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchOpen && suggestions[activeIndex]) {
      openProductSuggestion(suggestions[activeIndex].product)
      return
    }
    closeSearch()
    searchInputRef.current?.blur()
    scrollToCatalogTop()
  }

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault() // stops the browser from also clearing the input
      closeSearch()
      searchInputRef.current?.blur()
      return
    }

    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    if (!suggestions.length) return

    e.preventDefault()
    setSearchOpen(true)
    setActiveIndex((prev) => {
      if (e.key === 'ArrowDown') return (prev + 1) % suggestions.length
      return prev <= 0 ? suggestions.length - 1 : prev - 1
    })
  }

  // Close the panel when keyboard focus leaves the toolbar.
  const handleToolbarBlur = (e) => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) {
      closeSearch()
    }
  }

  const resetAllFilters = () => {
    setSelectedCategory('all')
    setSelectedFamily('All')
    setSelectedConcentration('All')
    setPriceLimit(null)
    setOnlyInStock(false)
    setSearchQuery('')
    setSortBy('featured')
    setCurrentPage(1)
    closeSearch()

    writeParams((params) => {
      params.delete('category')
      params.delete('search')
    })
    scrollToCatalogTop()
  }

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

  const activeFilters = [
    selectedCategory !== 'all' && {
      id: 'category',
      group: 'Collection',
      value: currentCategoryLabel,
      onRemove: () => updateCategory('all'),
      removeLabel: 'Remove collection filter',
    },
    selectedFamily !== 'All' && {
      id: 'family',
      group: 'Scent Family',
      value: selectedFamily,
      onRemove: () => applyFilter(setSelectedFamily, 'All'),
      removeLabel: 'Remove scent family filter',
    },
    selectedConcentration !== 'All' && {
      id: 'concentration',
      group: 'Concentration',
      value: selectedConcentration,
      onRemove: () => applyFilter(setSelectedConcentration, 'All'),
      removeLabel: 'Remove concentration filter',
    },
    hasPriceLimit && {
      id: 'price',
      group: 'Max Price',
      value: formatPrice(maxPrice),
      onRemove: () => applyFilter(setPriceLimit, null),
      removeLabel: 'Reset maximum price filter',
    },
    onlyInStock && {
      id: 'stock',
      group: 'Availability',
      value: 'In Stock',
      onRemove: () => applyFilter(setOnlyInStock, false),
      removeLabel: 'Remove availability filter',
    },
  ].filter(Boolean)

  const activeFilterCount = activeFilters.length
  const totalActiveCriteriaCount = activeFilterCount + (hasSearch ? 1 : 0)

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
    scrollToCatalogTop()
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

  // A plain render function, not a nested component, so the inputs are not
  // remounted (losing focus or an active drag) every time state changes.
  const renderFilterControls = () => (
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
          {[{ slug: 'all', name: 'All Fragrances' }, ...catalogCategories].map(
            (cat) => {
              const active = selectedCategory === cat.slug
              const count =
                cat.slug === 'all'
                  ? catalogProducts.length
                  : categoryCounts.get(cat.slug)

              return (
                <button
                  key={cat.slug}
                  type="button"
                  aria-pressed={active}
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
            }
          )}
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
                  aria-pressed={active}
                  onClick={() => applyFilter(setSelectedFamily, family)}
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
                aria-pressed={active}
                onClick={() => applyFilter(setSelectedConcentration, item)}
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
      {priceRange.max > priceRange.min && (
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
            min={priceRange.min}
            max={priceRange.max}
            step={priceRange.step}
            value={maxPrice}
            onChange={(e) => {
              const value = Number(e.target.value)
              setPriceLimit(value >= priceRange.max ? null : value)
              setCurrentPage(1)
            }}
            aria-label="Maximum price filter"
            aria-valuetext={String(formatPrice(maxPrice))}
            className="h-6 w-full cursor-pointer accent-[#171512]"
          />

          <div className="mt-1 flex justify-between text-[10.5px] tabular-nums text-[#8A8174]">
            <span>{formatPrice(priceRange.min)}</span>
            <span>{formatPrice(priceRange.max)}</span>
          </div>
        </div>
      )}

      {/* Stock */}
      <div className="border-t border-[#E9E2D7] pt-5">
        <button
          type="button"
          role="switch"
          aria-checked={onlyInStock}
          onClick={() => applyFilter(setOnlyInStock, !onlyInStock)}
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

  const showDropdown =
    searchOpen && (hasSearch || popularSearches.length > 0)
  const showSuggestionList = showDropdown && suggestions.length > 0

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
        <div
          ref={searchWrapperRef}
          onBlur={handleToolbarBlur}
          className="relative mx-auto max-w-[1440px] space-y-2.5 px-3.5 py-2.5 sm:space-y-3 sm:px-8 sm:py-3 lg:px-14"
        >
          {/* Primary Row: Header-Matching Search + Mobile Filters + Sort */}
          <div className="flex items-center gap-2 sm:gap-3">
            <form
              role="search"
              onSubmit={handleSearchSubmit}
              className="group flex h-10 min-w-0 flex-1 items-center gap-2 border border-[#DDD4C6] bg-white pl-3 pr-1.5 shadow-[0_4px_14px_rgba(23,21,18,0.03)] transition-colors focus-within:border-[#B18B50] sm:h-11 sm:gap-2.5 sm:pl-3.5 sm:pr-2"
            >
              <Search
                size={16}
                strokeWidth={1.7}
                className="shrink-0 text-[#9A7A48] transition-colors group-focus-within:text-[#171512]"
              />

              <input
                ref={searchInputRef}
                type="search"
                role="combobox"
                autoComplete="off"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  updateSearch(e.target.value)
                  setSearchOpen(true)
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search fragrances, notes, or brands..."
                aria-label="Search fragrances, notes, or brands"
                aria-autocomplete="list"
                aria-expanded={showSuggestionList}
                aria-controls={
                  showSuggestionList ? SUGGESTION_LIST_ID : undefined
                }
                aria-activedescendant={
                  showSuggestionList && suggestions[activeIndex]
                    ? `${SUGGESTION_LIST_ID}-${activeIndex}`
                    : undefined
                }
                className="min-w-0 flex-1 bg-transparent text-[16px] text-[#171512] outline-none placeholder:text-[#968D80] sm:text-[13.5px]"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    updateSearch('')
                    searchInputRef.current?.focus()
                  }}
                  aria-label="Clear search query"
                  className="shrink-0 rounded-full p-1 text-[#8A8174] transition-colors hover:bg-[#F4F0E8] hover:text-[#171512]"
                >
                  <X size={14} />
                </button>
              )}

              <button
                type="submit"
                onMouseEnter={() => setIsSearchBtnHovered(true)}
                onMouseLeave={() => setIsSearchBtnHovered(false)}
                onFocus={() => setIsSearchBtnHovered(true)}
                onBlur={() => setIsSearchBtnHovered(false)}
                style={{
                  backgroundColor: isSearchBtnHovered ? '#B18B50' : '#171512',
                  color: isSearchBtnHovered ? '#171512' : '#E8D5B2',
                }}
                className="hidden h-8 shrink-0 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors sm:inline-flex sm:items-center"
              >
                <span
                  style={{
                    color: isSearchBtnHovered ? '#171512' : '#E8D5B2',
                  }}
                  className="whitespace-nowrap"
                >
                  Search
                </span>
              </button>
            </form>

            {/* Mobile Filter Trigger */}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={mobileFilterOpen}
              onClick={() => {
                closeSearch()
                setMobileFilterOpen(true)
              }}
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
                onChange={(e) => applyFilter(setSortBy, e.target.value)}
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

          {/* Live Autocomplete Panel */}
          <AnimatePresence>
            {showDropdown && (
              <motion.div
                initial={
                  prefersReducedMotion ? false : { opacity: 0, y: -4 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-3.5 right-3.5 top-[52px] z-50 border border-[#E6DED2] bg-[#FCFBF8] shadow-[0_18px_40px_rgba(23,21,18,0.14)] sm:left-8 sm:right-8 sm:top-[58px] lg:left-14 lg:right-14"
              >
                {hasSearch ? (
                  <>
                    <div className="flex items-center justify-between border-b border-[#EFE9DF] px-3.5 py-2 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#8A8174]">
                      <span>
                        {loadingCatalog
                          ? 'Searching catalogue...'
                          : catalogError
                            ? 'Search unavailable'
                            : totalMatches > 0
                              ? `Matching Fragrances (${totalMatches})`
                              : 'No Matching Fragrances'}
                      </span>

                      <div className="flex items-center gap-3">
                        {totalMatches > 0 && (
                          <span className="hidden items-center gap-1 text-[9px] font-medium normal-case tracking-normal text-[#8A8174] sm:inline-flex">
                            <CornerDownLeft size={10} /> Use ↑↓ & Enter
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={closeSearch}
                          className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#9A7A48] hover:text-[#171512]"
                        >
                          Done
                        </button>
                      </div>
                    </div>

                    {suggestions.length > 0 ? (
                      <>
                        <ul
                          id={SUGGESTION_LIST_ID}
                          role="listbox"
                          aria-label="Suggested fragrances"
                          className="max-h-[320px] divide-y divide-[#EFE9DF] overflow-y-auto"
                        >
                          {suggestions.map(
                            ({ product, matchedNote }, idx) => {
                              const isHighlighted = idx === activeIndex
                              const isOutOfStock = product.inStock === false

                              return (
                                <li key={product.id} role="presentation">
                                  <button
                                    type="button"
                                    id={`${SUGGESTION_LIST_ID}-${idx}`}
                                    role="option"
                                    aria-selected={isHighlighted}
                                    tabIndex={-1}
                                    onMouseEnter={() => setActiveIndex(idx)}
                                    onClick={() =>
                                      openProductSuggestion(product)
                                    }
                                    className={`flex w-full items-center gap-3.5 px-3.5 py-2.5 text-left transition-colors ${
                                      isHighlighted
                                        ? 'bg-[#F3ECE0]'
                                        : 'hover:bg-[#F6F2EA]'
                                    }`}
                                  >
                                    <div className="h-12 w-10 shrink-0 overflow-hidden border border-[#E6DED2] bg-[#EFECE6]">
                                      {product.image ? (
                                        <img
                                          src={product.image}
                                          alt=""
                                          loading="lazy"
                                          decoding="async"
                                          className="h-full w-full object-cover"
                                        />
                                      ) : (
                                        <div className="flex h-full w-full items-center justify-center font-serif text-xs italic text-[#9A7A48]">
                                          FP
                                        </div>
                                      )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2">
                                        <span className="truncate text-[9px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48]">
                                          <HighlightMatch
                                            text={
                                              product.brand || "Fay'sParfique"
                                            }
                                            query={searchQuery}
                                          />
                                        </span>

                                        {isOutOfStock && (
                                          <span className="rounded-xs bg-[#171512]/10 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-[#6F665B]">
                                            Sold Out
                                          </span>
                                        )}
                                      </div>

                                      <p className="mt-0.5 truncate font-serif text-[15px] text-[#171512]">
                                        <HighlightMatch
                                          text={product.name}
                                          query={searchQuery}
                                        />
                                      </p>

                                      <p className="mt-0.5 truncate text-[11px] text-[#7D715E]">
                                        {product.scentFamily && (
                                          <HighlightMatch
                                            text={product.scentFamily}
                                            query={searchQuery}
                                          />
                                        )}
                                        {product.size && (
                                          <>
                                            {product.scentFamily && (
                                              <span className="mx-1.5 text-[#C5A46D]">
                                                ·
                                              </span>
                                            )}
                                            <span className="uppercase">
                                              {product.size}
                                            </span>
                                          </>
                                        )}
                                        {matchedNote && (
                                          <>
                                            {(product.scentFamily ||
                                              product.size) && (
                                              <span className="mx-1.5 text-[#C5A46D]">
                                                ·
                                              </span>
                                            )}
                                            <span>
                                              Note:{' '}
                                              <HighlightMatch
                                                text={matchedNote}
                                                query={searchQuery}
                                              />
                                            </span>
                                          </>
                                        )}
                                      </p>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-2.5">
                                      <span className="text-xs font-semibold tabular-nums text-[#171512] sm:text-sm">
                                        {formatPrice(product.price)}
                                      </span>
                                      <ArrowRight
                                        size={14}
                                        className="text-[#9A7A48]"
                                      />
                                    </div>
                                  </button>
                                </li>
                              )
                            }
                          )}
                        </ul>

                        {totalMatches > suggestions.length && (
                          <button
                            type="button"
                            onClick={() => {
                              closeSearch()
                              scrollToCatalogTop()
                            }}
                            className="flex w-full items-center justify-center gap-2 border-t border-[#E6DED2] bg-[#F4EFE6] px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#171512] transition-colors hover:bg-[#171512] hover:text-[#E8D5B2]"
                          >
                            <span>
                              View all {totalMatches} results for “
                              {trimmedSearch}”
                            </span>
                            <ArrowRight size={13} />
                          </button>
                        )}
                      </>
                    ) : (
                      !loadingCatalog &&
                      !catalogError && (
                        <div className="px-4 py-5 text-center">
                          <p className="text-xs text-[#6F665B]">
                            No fragrances found matching “
                            <span className="font-semibold text-[#171512]">
                              {trimmedSearch}
                            </span>
                            ”.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              updateSearch('')
                              closeSearch()
                            }}
                            className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48] underline underline-offset-4 hover:text-[#171512]"
                          >
                            <span>Browse All Fragrances</span>
                            <ArrowRight size={12} />
                          </button>
                        </div>
                      )
                    )}
                  </>
                ) : (
                  /* Dynamic Popular Searches from Live Catalogue */
                  <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                    <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      <span className="flex shrink-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7D715E]">
                        <Sparkles size={11} className="text-[#9A7A48]" />
                        Popular:
                      </span>

                      {popularSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            updateSearch(term)
                            searchInputRef.current?.focus()
                          }}
                          className="shrink-0 rounded-full border border-[#E5DEC9] bg-white px-3 py-1 text-[11px] font-medium text-[#4C4841] transition-colors hover:border-[#B18B50] hover:bg-[#171512] hover:text-[#E8D5B2]"
                        >
                          {term}
                        </button>
                      ))}
                    </div>

                    <span className="hidden shrink-0 text-[10px] text-[#8A8174] md:inline">
                      Press{' '}
                      <kbd className="rounded border border-[#DDD4C6] bg-white px-1.5 py-0.5 font-sans text-[9.5px] text-[#514A40]">
                        Esc
                      </kbd>{' '}
                      to close
                    </span>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mobile Collection Quick-Switch Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden">
            {[{ slug: 'all', name: 'All' }, ...catalogCategories].map((cat) => {
              const active = selectedCategory === cat.slug
              return (
                <button
                  key={cat.slug}
                  type="button"
                  aria-pressed={active}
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
                role="group"
                aria-label="Scent families"
                className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {scentFamilies.map((family) => {
                  const active = selectedFamily === family

                  return (
                    <button
                      key={family}
                      type="button"
                      aria-pressed={active}
                      onClick={() => applyFilter(setSelectedFamily, family)}
                      className={`relative min-h-[32px] shrink-0 rounded-full border px-3.5 py-1 text-[11px] tracking-[0.04em] transition-colors ${
                        active
                          ? 'border-[#171512] font-medium text-[#E8D5B2]'
                          : 'border-transparent text-[#5E564B] hover:border-[#E4DDD1] hover:bg-white hover:text-[#171512]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="activeShopFamilyPill"
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : {
                                  type: 'spring',
                                  stiffness: 440,
                                  damping: 34,
                                }
                          }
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

            {renderFilterControls()}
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
                ) : catalogError ? (
                  <span className="font-medium text-[#171512]">
                    Fragrances are unavailable right now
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
                            layout={!prefersReducedMotion}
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

            {/* Loading / Error / Empty State / Product Grid */}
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
            ) : catalogError ? (
              <div
                role="alert"
                className="border border-[#E8E1D6] bg-[#FCFBF8] px-5 py-14 text-center sm:px-6 sm:py-20"
              >
                <AlertCircle
                  size={28}
                  strokeWidth={1.5}
                  className="mx-auto mb-4 text-[#9A7A48]"
                />
                <h2 className="font-serif text-2xl text-[#171512]">
                  We couldn’t load the collection.
                </h2>
                <p className="mx-auto mt-2.5 max-w-[350px] text-[13px] leading-relaxed text-[#6E665B]">
                  Please check your connection and try again.
                </p>
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
                  className="mt-6 inline-flex min-h-[44px] items-center gap-2 px-6 py-3 text-[10.5px] font-semibold uppercase tracking-[0.17em] transition-opacity hover:opacity-90"
                >
                  <RotateCcw size={13} />
                  <span>Try Again</span>
                </button>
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
                <div className="relative grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-6 sm:gap-y-11 md:grid-cols-3">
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
                </div>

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
          <motion.div
            key="filter-drawer"
            initial="closed"
            animate="open"
            exit="closed"
            className="lg:hidden"
          >
            <motion.div
              variants={{ closed: { opacity: 0 }, open: { opacity: 1 } }}
              transition={prefersReducedMotion ? { duration: 0 } : undefined}
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 z-[60] bg-[#11100E]/55 backdrop-blur-[2px]"
            />

            <motion.aside
              ref={drawerRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label="Filter fragrances"
              variants={{ closed: { x: '100%' }, open: { x: 0 } }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', damping: 30, stiffness: 320 }
              }
              className="fixed inset-y-0 right-0 z-[70] flex w-[90%] max-w-[380px] flex-col bg-[#F8F6F1] shadow-2xl outline-none"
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
                    {filteredProducts.length} matching{' '}
                    {filteredProducts.length === 1 ? 'fragrance' : 'fragrances'}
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
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
                {renderFilterControls()}
              </div>

              {/* Drawer Footer */}
              <div className="border-t border-[#E8E1D6] bg-[#FCFBF8] p-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileFilterOpen(false)
                    scrollToCatalogTop()
                  }}
                  style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
                  className="flex min-h-[48px] w-full items-center justify-center text-[10.5px] font-semibold uppercase tracking-[0.2em] transition-opacity hover:opacity-90"
                >
                  <span>
                    Show {filteredProducts.length}{' '}
                    {filteredProducts.length === 1 ? 'Result' : 'Results'}
                  </span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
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
            onClick={() =>
              window.scrollTo({ top: 0, behavior: scrollBehavior })
            }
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