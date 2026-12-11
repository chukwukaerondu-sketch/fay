import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react'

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
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-sm border border-[#E2DACB] bg-[#F8F6F1]">
        <img
          src={brand.image}
          alt={`${brand.name} fragrance bottle`}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    )
  }

  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm border border-[#C5A46D]/50 font-serif text-xs tracking-[0.08em]"
    >
      {brand.monogram}
    </span>
  )
}

export default function PopularBrandsCarousel() {
  const prefersReducedMotion = useReducedMotion()
  const dragStartXRef = useRef(null)

  const [visibleCount, setVisibleCount] = useState(() =>
    typeof window !== 'undefined' ? getVisibleCardsCount(window.innerWidth) : 4
  )
  const [startIndex, setStartIndex] = useState(0)
  const [hoveredBtn, setHoveredBtn] = useState(null)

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
    dragStartXRef.current = e.clientX
  }

  const handlePointerUp = (e) => {
    if (dragStartXRef.current === null) return
    const deltaX = e.clientX - dragStartXRef.current
    dragStartXRef.current = null

    if (Math.abs(deltaX) < 42) return
    if (deltaX < 0) {
      handleNext()
    } else {
      handlePrev()
    }
  }

  return (
    <section
      aria-labelledby="popular-brands-heading"
      className="border-t border-[#E8E1D6] bg-[#F8F6F1] px-4 py-12 font-sans text-[#171512] antialiased sm:px-8 sm:py-16 lg:px-14"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Minimal Header */}
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
              Popular Houses
            </p>
            <h2
              id="popular-brands-heading"
              className="mt-1.5 font-serif text-[28px] font-normal leading-tight tracking-[-0.02em] text-[#171512] sm:text-[36px]"
            >
              Brands &amp; Signatures
              <span className="ml-1 italic text-[#B18B50]">.</span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              onMouseEnter={() => setHoveredBtn('prev')}
              onMouseLeave={() => setHoveredBtn(null)}
              onFocus={() => setHoveredBtn('prev')}
              onBlur={() => setHoveredBtn(null)}
              aria-label="Previous brands"
              style={{
                backgroundColor: hoveredBtn === 'prev' ? '#EFECE4' : '#FCFBF8',
                color: '#171512',
              }}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E2DACB] transition-colors"
            >
              <ChevronLeft size={15} />
            </button>

            <button
              type="button"
              onClick={handleNext}
              onMouseEnter={() => setHoveredBtn('next')}
              onMouseLeave={() => setHoveredBtn(null)}
              onFocus={() => setHoveredBtn('next')}
              onBlur={() => setHoveredBtn(null)}
              aria-label="Next brands"
              style={{
                backgroundColor: hoveredBtn === 'next' ? '#B18B50' : '#171512',
                color: hoveredBtn === 'next' ? '#171512' : '#E8D5B2',
              }}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#171512] transition-colors"
            >
              <ChevronRight
                size={15}
                style={{
                  color: hoveredBtn === 'next' ? '#171512' : '#E8D5B2',
                }}
              />
            </button>
          </div>
        </div>

        {/* Minimalist Cards with Visual Slot & Signature Perfumes */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Popular perfume brands and signature scents"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          className="grid touch-pan-y grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
        >
          {visibleBrands.map((brand, idx) => (
            <motion.div
              key={`${safeStartIndex}-${brand.id}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.22,
                delay: idx * 0.03,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group flex flex-col justify-between border border-[#E8E1D6] bg-[#FCFBF8] p-6 transition-colors duration-200 hover:border-[#C5A46D]"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <BrandVisual brand={brand} />

                  <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#8A7D6B]">
                    {brand.origin}
                  </span>
                </div>

                <h3 className="mt-4 font-serif text-2xl font-normal text-[#171512]">
                  {brand.name}
                </h3>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {brand.signatureScents.map((scent) => (
                    <Link
                      key={scent}
                      to={`/shop?search=${encodeURIComponent(
                        `${brand.name} ${scent}`
                      )}`}
                      className="rounded-full border border-[#E6DEC8] bg-[#F8F6F1] px-2.5 py-0.5 text-[11px] text-[#514A40] transition-colors hover:border-[#B18B50] hover:bg-[#EFE8DC] hover:text-[#171512]"
                    >
                      {scent}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-1">
                <Link
                  to={`/shop?search=${encodeURIComponent(brand.name)}`}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#171512] transition-colors group-hover:text-[#9A7A48]"
                >
                  <span>Explore House</span>
                  <ArrowUpRight
                    size={13}
                    className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Minimal Dot Indicators */}
        {totalPages > 1 && (
          <div className="mt-7 flex items-center justify-center gap-1.5">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const active = idx === safeStartIndex
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStartIndex(idx)}
                  aria-label={`Slide ${idx + 1} of ${totalPages}`}
                  aria-current={active ? 'true' : undefined}
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    active
                      ? 'w-6 bg-[#171512]'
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