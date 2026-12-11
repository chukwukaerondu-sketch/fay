import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, ArrowUpRight, Sparkles } from 'lucide-react'

// Replace null with local imports (e.g. import lattafaImg from '../assets/brands/lattafa.webp')
const POPULAR_NIGERIA_BRANDS = [
  {
    id: 'lattafa',
    monogram: 'LF',
    name: 'Lattafa',
    origin: 'Dubai',
    image: null,
    signatureScents: ['Khamrah', 'Asad', 'Yara'],
  },
  {
    id: 'swiss-arabian',
    monogram: 'SA',
    name: 'Swiss Arabian',
    origin: 'UAE',
    image: null,
    signatureScents: ['Shaghaf Oud', 'Casablanca', 'Vanilla 01'],
  },
  {
    id: 'armaf',
    monogram: 'AM',
    name: 'Armaf',
    origin: 'Dubai',
    image: null,
    signatureScents: ['Club de Nuit Intense', 'Imperiale'],
  },
  {
    id: 'afnan',
    monogram: 'AF',
    name: 'Afnan',
    origin: 'UAE',
    image: null,
    signatureScents: ['9PM', 'Supremacy Collector’s Edition'],
  },
  {
    id: 'rasasi',
    monogram: 'RS',
    name: 'Rasasi',
    origin: 'Dubai',
    image: null,
    signatureScents: ['Hawas', 'Hawas Ice'],
  },
  {
    id: 'al-haramain',
    monogram: 'AH',
    name: 'Al Haramain',
    origin: 'Arabian House',
    image: null,
    signatureScents: ['Amber Oud Gold', 'Signature'],
  },
  {
    id: 'toke-makinwa',
    monogram: 'TM',
    name: 'Toke Makinwa Beauty',
    origin: 'Nigeria',
    image: null,
    signatureScents: ['Dive', 'Vogue', 'Oud Rush'],
  },
  {
    id: 'the-street-scent',
    monogram: 'SS',
    name: 'The Street Scent',
    origin: 'Nigeria',
    image: null,
    signatureScents: ['Last Last', 'Oud Desire', 'En Vogue'],
  },
  {
    id: 'dior',
    monogram: 'DR',
    name: 'Dior',
    origin: 'France',
    image: null,
    signatureScents: ['Sauvage', 'Miss Dior'],
  },
  {
    id: 'chanel',
    monogram: 'CH',
    name: 'Chanel',
    origin: 'France',
    image: null,
    signatureScents: ['Coco Mademoiselle', 'Chance'],
  },
  {
    id: 'tom-ford',
    monogram: 'TF',
    name: 'Tom Ford',
    origin: 'Luxury',
    image: null,
    signatureScents: ['Oud Wood', 'Black Orchid'],
  },
  {
    id: 'ysl',
    monogram: 'YSL',
    name: 'Yves Saint Laurent',
    origin: 'France',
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
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm border border-[#C5A46D]/45 bg-[#171512] p-1 shadow-[0_6px_16px_-6px_rgba(23,21,18,0.35)] transition-transform duration-300 group-hover:scale-[1.03]"
    >
      <span className="flex h-full w-full items-center justify-center rounded-[1px] border border-[#C5A46D]/25 font-serif text-xs tracking-[0.12em] text-[#E8D5B2]">
        {brand.monogram}
      </span>
    </div>
  )
}

export default function PopularBrandsCarousel() {
  const prefersReducedMotion = useReducedMotion()
  const dragStartRef = useRef(null)

  const [visibleCount, setVisibleCount] = useState(() =>
    typeof window !== 'undefined' ? getVisibleCardsCount(window.innerWidth) : 4
  )
  const [startIndex, setStartIndex] = useState(0)

  useEffect(() => {
    const handleResize = () => {
      setVisibleCount(getVisibleCardsCount(window.innerWidth))
    }
    handleResize()
    window.addEventListener('resize', handleResize, { passive: true })
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const maxStartIndex = Math.max(
    0,
    POPULAR_NIGERIA_BRANDS.length - visibleCount
  )
  const safeStartIndex = Math.min(startIndex, maxStartIndex)
  const totalPages = maxStartIndex + 1

  const handleNext = useCallback(() => {
    setStartIndex((prev) => (prev >= maxStartIndex ? 0 : prev + 1))
  }, [maxStartIndex])

  const handlePrev = useCallback(() => {
    setStartIndex((prev) => (prev <= 0 ? maxStartIndex : prev - 1))
  }, [maxStartIndex])

  const visibleBrands = useMemo(
    () =>
      POPULAR_NIGERIA_BRANDS.slice(
        safeStartIndex,
        safeStartIndex + visibleCount
      ),
    [safeStartIndex, visibleCount]
  )

  const handlePointerDown = (e) => {
    if (e.target.closest('a, button')) return
    dragStartRef.current = { x: e.clientX, y: e.clientY }
  }

  const handlePointerUp = (e) => {
    if (!dragStartRef.current) return
    const deltaX = e.clientX - dragStartRef.current.x
    const deltaY = e.clientY - dragStartRef.current.y
    dragStartRef.current = null

    if (Math.abs(deltaX) < 44 || Math.abs(deltaX) < Math.abs(deltaY)) return
    if (deltaX < 0) {
      handleNext()
    } else {
      handlePrev()
    }
  }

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
        <div className="mb-9 flex flex-col justify-between gap-5 border-b border-[#EAE3D5] pb-6 sm:mb-11 sm:flex-row sm:items-end">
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

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <span className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#8A7D6B] tabular-nums">
              {String(safeStartIndex + 1).padStart(2, '0')} /{' '}
              {String(totalPages).padStart(2, '0')}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous brands"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DFD5C3] bg-[#FCFBF8] text-[#171512] shadow-2xs transition-all duration-200 hover:border-[#B18B50] hover:bg-[#EFECE4] active:scale-95"
              >
                <ChevronLeft size={16} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next brands"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#171512] bg-[#171512] text-[#E8D5B2] shadow-2xs transition-all duration-200 hover:border-[#B18B50] hover:bg-[#B18B50] hover:text-[#171512] active:scale-95"
              >
                <ChevronRight size={16} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>

        {/* Luxury Brand Cards */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Popular perfume brands and signature scents"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          className="grid touch-pan-y grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 xl:gap-6"
        >
          {visibleBrands.map((brand, idx) => (
            <motion.article
              key={`${safeStartIndex}-${brand.id}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.26,
                delay: idx * 0.04,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group relative flex flex-col justify-between overflow-hidden rounded-xs border border-[#E6DEC8] bg-[#FCFBF8] p-6 shadow-[0_12px_30px_-20px_rgba(23,21,18,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C5A46D] hover:shadow-[0_18px_36px_-20px_rgba(154,122,72,0.28)]"
            >
              {/* Top Champagne Accent Line on Hover */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] scale-x-0 bg-gradient-to-r from-transparent via-[#C5A46D] to-transparent transition-transform duration-300 group-hover:scale-x-100"
              />

              <div>
                <div className="flex items-start justify-between gap-3">
                  <BrandVisual brand={brand} />

                  <span className="rounded-full border border-[#EAE2D3] bg-[#F8F6F1] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#8A7D6B] transition-colors group-hover:border-[#DECBA9] group-hover:text-[#9A7A48]">
                    {brand.origin}
                  </span>
                </div>

                <h3 className="mt-5 font-serif text-[25px] font-normal leading-snug tracking-[-0.01em] text-[#171512] transition-colors group-hover:text-[#171512]">
                  {brand.name}
                </h3>

                <p className="mt-2 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9A8D7A]">
                  Signature Bottles
                </p>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {brand.signatureScents.map((scent) => (
                    <Link
                      key={scent}
                      to={`/shop?search=${encodeURIComponent(
                        `${brand.name} ${scent}`
                      )}`}
                      className="rounded-full border border-[#E6DEC8] bg-[#F8F6F1] px-3 py-1 text-[11px] font-medium text-[#514A40] transition-all duration-200 hover:border-[#B18B50] hover:bg-[#171512] hover:text-[#E8D5B2]"
                    >
                      {scent}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-7 border-t border-[#EFE9DC] pt-4">
                <Link
                  to={`/shop?search=${encodeURIComponent(brand.name)}`}
                  className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#171512] transition-colors group-hover:text-[#9A7A48]"
                >
                  <span>Explore House</span>
                  <ArrowUpRight
                    size={14}
                    className="text-[#9A7A48] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </Link>
              </div>
            </motion.article>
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
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    active
                      ? 'w-7 bg-[#171512]'
                      : 'w-1.5 bg-[#D8CFC0] hover:bg-[#B18B50]'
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