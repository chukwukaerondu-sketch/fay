import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Sparkles,
  Pause,
  Play,
} from 'lucide-react'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'
const AUTOPLAY_INTERVAL_MS = 3800

const ORIGIN_FILTERS = [
  { id: 'all', label: 'All Houses' },
  { id: 'arabian', label: 'Arabian & Niche' },
  { id: 'designer', label: 'Designer' },
  { id: 'nigeria', label: 'Made in Nigeria' },
]

// Replace null with local imports (e.g. import lattafaImg from '../assets/brands/lattafa.webp')
const POPULAR_NIGERIA_BRANDS = [
  {
    id: 'lattafa',
    monogram: 'LF',
    name: 'Lattafa',
    origin: 'Dubai',
    tier: 'arabian',
    image: null,
    signatureScents: ['Khamrah', "Bade'e Al Oud Honor & Glory", 'Asad'],
  },
  {
    id: 'swiss-arabian',
    monogram: 'SA',
    name: 'Swiss Arabian',
    origin: 'UAE',
    tier: 'arabian',
    image: null,
    signatureScents: ['Shaghaf Oud', 'Casablanca', 'Vanilla 01'],
  },
  {
    id: 'armaf',
    monogram: 'AM',
    name: 'Armaf',
    origin: 'Dubai',
    tier: 'arabian',
    image: null,
    signatureScents: ['Club de Nuit Intense Man', 'Club de Nuit Woman'],
  },
  {
    id: 'afnan',
    monogram: 'AF',
    name: 'Afnan',
    origin: 'UAE',
    tier: 'arabian',
    image: null,
    signatureScents: ['9PM', 'Supremacy Collector’s Edition'],
  },
  {
    id: 'rasasi',
    monogram: 'RS',
    name: 'Rasasi',
    origin: 'Dubai',
    tier: 'arabian',
    image: null,
    signatureScents: ['Hawas for Him', 'Hawas Ice'],
  },
  {
    id: 'al-haramain',
    monogram: 'AH',
    name: 'Al Haramain',
    origin: 'Arabian House',
    tier: 'arabian',
    image: null,
    signatureScents: ['Amber Oud Gold', 'Signature'],
  },
  {
    id: 'toke-makinwa',
    monogram: 'TM',
    name: 'Toke Makinwa Beauty',
    origin: 'Nigeria',
    tier: 'nigeria',
    image: null,
    signatureScents: ['Dive', 'Vogue', 'Oud Rush'],
  },
  {
    id: 'the-street-scent',
    monogram: 'SS',
    name: 'The Street Scent',
    origin: 'Nigeria',
    tier: 'nigeria',
    image: null,
    signatureScents: ['Last Last', 'Oud Desire', 'En Vogue'],
  },
  {
    id: 'dior',
    monogram: 'DR',
    name: 'Dior',
    origin: 'France',
    tier: 'designer',
    image: null,
    signatureScents: ['Sauvage', 'Miss Dior'],
  },
  {
    id: 'chanel',
    monogram: 'CH',
    name: 'Chanel',
    origin: 'France',
    tier: 'designer',
    image: null,
    signatureScents: ['Coco Mademoiselle', 'Chance'],
  },
  {
    id: 'tom-ford',
    monogram: 'TF',
    name: 'Tom Ford',
    origin: 'Luxury',
    tier: 'designer',
    image: null,
    signatureScents: ['Oud Wood', 'Black Orchid'],
  },
  {
    id: 'ysl',
    monogram: 'YSL',
    name: 'Yves Saint Laurent',
    origin: 'France',
    tier: 'designer',
    image: null,
    signatureScents: ['Libre', 'Black Opium', 'MYSLF'],
  },
]

function getVisibleCardsCount(width) {
  if (width >= 1280) return 4
  if (width >= 768) return 3
  if (width >= 640) return 2
  return 1
}

function BrandVisual({ brand }) {
  const [imgError, setImgError] = useState(false)

  if (brand.image && !imgError) {
    return (
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-sm border border-[#DFD5C3] bg-[#F8F6F1] shadow-2xs">
        <img
          src={brand.image}
          alt={`${brand.name} fragrance bottle`}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      style={{ backgroundColor: '#171512' }}
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm border border-[#C5A46D]/45 p-1 shadow-[0_6px_16px_-6px_rgba(23,21,18,0.35)] transition-transform duration-300 group-hover:scale-[1.03]"
    >
      <span
        style={{ color: '#E8D5B2' }}
        className="flex h-full w-full items-center justify-center rounded-[1px] border border-[#C5A46D]/25 font-serif text-xs tracking-[0.12em]"
      >
        {brand.monogram}
      </span>
    </div>
  )
}

function SignatureScentPill({ brandName, scent }) {
  const [hovered, setHovered] = useState(false)

  return (
    <Link
      to={`/shop?search=${encodeURIComponent(`${brandName} ${scent}`)}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      style={{
        backgroundColor: hovered ? '#171512' : '#F8F6F1',
        borderColor: hovered ? '#B18B50' : '#E6DEC8',
        color: hovered ? '#E8D5B2' : '#514A40',
      }}
      className="rounded-full border px-3 py-1 text-[11px] font-medium transition-colors duration-200"
    >
      {scent}
    </Link>
  )
}

function BrandCard({
  brand,
  index,
  safeStartIndex,
  liveCount,
  prefersReducedMotion,
}) {
  const [cardHovered, setCardHovered] = useState(false)

  return (
    <motion.article
      key={`${safeStartIndex}-${brand.id}`}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay: index * 0.04,
        ease: [0.22, 1, 0.36, 1],
      }}
      onMouseEnter={() => setCardHovered(true)}
      onMouseLeave={() => setCardHovered(false)}
      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-xs border border-[#E6DEC8] bg-[#FCFBF8] p-6 shadow-[0_12px_30px_-20px_rgba(23,21,18,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C5A46D] hover:shadow-[0_18px_36px_-20px_rgba(154,122,72,0.28)]"
    >
      {/* Top Champagne Accent Line on Hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] scale-x-0 bg-gradient-to-r from-transparent via-[#C5A46D] to-transparent transition-transform duration-300 group-hover:scale-x-100"
      />

      <div>
        <div className="flex items-start justify-between gap-3">
          <BrandVisual brand={brand} />

          <div className="flex flex-col items-end gap-1.5">
            <span className="rounded-full border border-[#EAE2D3] bg-[#F8F6F1] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#8A7D6B] transition-colors group-hover:border-[#DECBA9] group-hover:text-[#9A7A48]">
              {brand.origin}
            </span>

            {liveCount > 0 && (
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48] tabular-nums">
                {liveCount} {liveCount === 1 ? 'bottle' : 'bottles'}
              </span>
            )}
          </div>
        </div>

        <h3 className="mt-5 font-serif text-[25px] font-normal leading-snug tracking-[-0.01em] text-[#171512]">
          {brand.name}
        </h3>

        <p className="mt-2 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9A8D7A]">
          Signature Bottles
        </p>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {brand.signatureScents.map((scent) => (
            <SignatureScentPill
              key={scent}
              brandName={brand.name}
              scent={scent}
            />
          ))}
        </div>
      </div>

      <div className="mt-7 border-t border-[#EFE9DC] pt-4">
        <Link
          to={`/shop?search=${encodeURIComponent(brand.name)}`}
          style={{ color: cardHovered ? '#9A7A48' : '#171512' }}
          className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] transition-colors duration-200"
        >
          <span>Explore House</span>
          <ArrowUpRight
            size={14}
            style={{ color: '#9A7A48' }}
            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Link>
      </div>
    </motion.article>
  )
}

export default function PopularBrandsCarousel() {
  const prefersReducedMotion = useReducedMotion()
  const dragStartRef = useRef(null)
  const resumeTimerRef = useRef(null)

  const [visibleCount, setVisibleCount] = useState(() =>
    typeof window !== 'undefined' ? getVisibleCardsCount(window.innerWidth) : 4
  )
  const [selectedOrigin, setSelectedOrigin] = useState('all')
  const [startIndex, setStartIndex] = useState(0)
  const [brandCounts, setBrandCounts] = useState({})
  const [isNextHovered, setIsNextHovered] = useState(false)

  // Autoplay controls
  const [isUserPaused, setIsUserPaused] = useState(false)
  const [isInteracting, setIsInteracting] = useState(false)
  const [isDocumentHidden, setIsDocumentHidden] = useState(false)

  useEffect(() => {
    const handleResize = () => {
      setVisibleCount(getVisibleCardsCount(window.innerWidth))
    }
    handleResize()
    window.addEventListener('resize', handleResize, { passive: true })
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsDocumentHidden(document.hidden)
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) {
        window.clearTimeout(resumeTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    let active = true

    const fetchCounts = async () => {
      try {
        // Omitting Content-Type on GET prevents a CORS OPTIONS preflight request
        const res = await fetch(`${API_BASE}/products?limit=100`, {
          method: 'GET',
        })
        const json = await res.json().catch(() => null)
        const list = Array.isArray(json?.data?.products)
          ? json.data.products
          : Array.isArray(json?.data)
            ? json.data
            : []

        if (!active || list.length === 0) return

        const counts = {}
        for (const item of list) {
          const brandText = String(item?.brand || '').toLowerCase()
          const nameText = String(item?.name || '').toLowerCase()
          for (const brand of POPULAR_NIGERIA_BRANDS) {
            const key = brand.name.toLowerCase()
            if (brandText.includes(key) || nameText.startsWith(key)) {
              counts[brand.id] = (counts[brand.id] || 0) + 1
            }
          }
        }

        setBrandCounts(counts)
      } catch {
        // Keep static curated list cleanly if live count check fails
      }
    }

    fetchCounts()
    return () => {
      active = false
    }
  }, [])

  const filteredBrands = useMemo(() => {
    if (selectedOrigin === 'all') return POPULAR_NIGERIA_BRANDS
    return POPULAR_NIGERIA_BRANDS.filter(
      (brand) => brand.tier === selectedOrigin
    )
  }, [selectedOrigin])

  useEffect(() => {
    setStartIndex(0)
  }, [selectedOrigin, visibleCount])

  const maxStartIndex = Math.max(0, filteredBrands.length - visibleCount)
  const safeStartIndex = Math.min(startIndex, maxStartIndex)
  const totalPages = maxStartIndex + 1

  const handleNext = useCallback(() => {
    setStartIndex((prev) => (prev >= maxStartIndex ? 0 : prev + 1))
  }, [maxStartIndex])

  const handlePrev = useCallback(() => {
    setStartIndex((prev) => (prev <= 0 ? maxStartIndex : prev - 1))
  }, [maxStartIndex])

  // Automatic carousel movement
  useEffect(() => {
    if (
      prefersReducedMotion ||
      isUserPaused ||
      isInteracting ||
      isDocumentHidden ||
      totalPages <= 1
    ) {
      return
    }

    const interval = window.setInterval(() => {
      handleNext()
    }, AUTOPLAY_INTERVAL_MS)

    return () => window.clearInterval(interval)
  }, [
    prefersReducedMotion,
    isUserPaused,
    isInteracting,
    isDocumentHidden,
    totalPages,
    handleNext,
  ])

  const visibleBrands = useMemo(
    () => filteredBrands.slice(safeStartIndex, safeStartIndex + visibleCount),
    [filteredBrands, safeStartIndex, visibleCount]
  )

  const handlePointerDown = (e) => {
    if (e.target.closest('a, button')) return
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current)
    }
    setIsInteracting(true)
    dragStartRef.current = { x: e.clientX, y: e.clientY }
  }

  const handlePointerUp = (e) => {
    if (dragStartRef.current) {
      const deltaX = e.clientX - dragStartRef.current.x
      const deltaY = e.clientY - dragStartRef.current.y
      dragStartRef.current = null

      if (Math.abs(deltaX) >= 44 && Math.abs(deltaX) >= Math.abs(deltaY)) {
        if (deltaX < 0) {
          handleNext()
        } else {
          handlePrev()
        }
      }
    }

    resumeTimerRef.current = window.setTimeout(() => {
      setIsInteracting(false)
    }, 1500)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      handleNext()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      handlePrev()
    }
  }

  const nextBg = isNextHovered ? '#B18B50' : '#171512'
  const nextFg = isNextHovered ? '#171512' : '#E8D5B2'

  return (
    <section
      aria-labelledby="popular-brands-heading"
      className="relative overflow-hidden border-t border-[#E6DEC8] bg-[#F8F6F1] px-4 py-14 font-sans text-[#171512] antialiased sm:px-8 sm:py-18 lg:px-14 lg:py-20"
    >
      {/* Subtle Atelier Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-64 w-96 rounded-full bg-[#C5A46D]/[0.06] blur-3xl"
      />

      <div className="relative mx-auto max-w-[1440px]">
        {/* Editorial Section Header */}
        <div className="mb-7 flex flex-col justify-between gap-5 border-b border-[#EAE3D5] pb-6 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A7A48]">
              <Sparkles size={11} />
              <span>Curated Houses</span>
            </div>

            <h2
              id="popular-brands-heading"
              className="mt-2 font-serif text-[30px] font-normal leading-[1.12] tracking-[-0.02em] text-[#171512] sm:text-[38px] lg:text-[42px]"
            >
              Brands & Signatures
              <span className="ml-1 italic text-[#B18B50]">.</span>
            </h2>

            <p className="mt-2 max-w-md text-[13px] leading-relaxed text-[#6E665B]">
              Iconic Arabian houses, coveted niches, and beloved local favorites
              known for unmistakable trail and longevity.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end sm:gap-4">
            {totalPages > 1 && (
              <button
                type="button"
                onClick={() => setIsUserPaused((prev) => !prev)}
                aria-label={
                  isUserPaused
                    ? 'Resume automatic brand carousel'
                    : 'Pause automatic brand carousel'
                }
                style={{ backgroundColor: '#FCFBF8', color: '#171512' }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DFD5C3] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] shadow-2xs transition-colors hover:border-[#B18B50] hover:bg-[#F2ECE0]"
              >
                {isUserPaused ? (
                  <Play size={11} style={{ color: '#9A7A48' }} />
                ) : (
                  <Pause size={11} style={{ color: '#9A7A48' }} />
                )}
                <span>{isUserPaused ? 'Play' : 'Pause'}</span>
              </button>
            )}

            <span className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#8A7D6B] tabular-nums">
              {String(safeStartIndex + 1).padStart(2, '0')} /{' '}
              {String(totalPages).padStart(2, '0')}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous brands"
                style={{ backgroundColor: '#FCFBF8', color: '#171512' }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DFD5C3] shadow-2xs transition-all duration-200 hover:border-[#B18B50] hover:bg-[#EFECE4] active:scale-95"
              >
                <ChevronLeft size={16} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={handleNext}
                onMouseEnter={() => setIsNextHovered(true)}
                onMouseLeave={() => setIsNextHovered(false)}
                onFocus={() => setIsNextHovered(true)}
                onBlur={() => setIsNextHovered(false)}
                aria-label="Next brands"
                style={{
                  backgroundColor: nextBg,
                  borderColor: isNextHovered ? '#B18B50' : '#171512',
                  color: nextFg,
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-2xs transition-colors duration-200 active:scale-95"
              >
                <ChevronRight
                  size={16}
                  strokeWidth={1.75}
                  style={{ color: nextFg }}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Origin Filter Bar */}
        <div
          role="tablist"
          aria-label="Filter perfume houses by origin"
          className="mb-7 flex flex-wrap items-center gap-2"
        >
          {ORIGIN_FILTERS.map((tab) => {
            const active = selectedOrigin === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedOrigin(tab.id)}
                style={{
                  backgroundColor: active ? '#171512' : '#FCFBF8',
                  borderColor: active ? '#171512' : '#E2DACB',
                  color: active ? '#E8D5B2' : '#5C5347',
                }}
                className="rounded-full border px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200"
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Luxury Brand Cards */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Popular perfume brands and signature scents"
          tabIndex={0}
          onMouseEnter={() => setIsInteracting(true)}
          onMouseLeave={() => setIsInteracting(false)}
          onFocusCapture={() => setIsInteracting(true)}
          onBlurCapture={() => setIsInteracting(false)}
          onKeyDown={handleKeyDown}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          className="grid touch-pan-y grid-cols-1 gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B18B50] sm:grid-cols-2 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 xl:gap-6"
        >
          {visibleBrands.map((brand, idx) => (
            <BrandCard
              key={`${safeStartIndex}-${brand.id}`}
              brand={brand}
              index={idx}
              safeStartIndex={safeStartIndex}
              liveCount={brandCounts[brand.id] || 0}
              prefersReducedMotion={prefersReducedMotion}
            />
          ))}
        </div>

        {/* Pagination Dots */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const active = idx === safeStartIndex
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStartIndex(idx)}
                  aria-label={`Slide ${idx + 1} of ${totalPages}`}
                  aria-current={active ? 'true' : undefined}
                  style={{
                    backgroundColor: active ? '#171512' : '#D8CFC0',
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    active ? 'w-7' : 'w-1.5 hover:bg-[#B18B50]'
                  }`}
                />
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
