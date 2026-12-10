import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories } from '../data/mockData'

const AUTOPLAY_INTERVAL = 4200

export default function Categories() {
  const trackRef = useRef(null)
  const isRepositioningRef = useRef(false)
  const scrollEndTimerRef = useRef(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [isMobile, setIsMobile] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  const count = categories.length

  // Triple the list on mobile for seamless bi-directional infinite swiping & autoplay
  const renderedCategories = useMemo(() => {
    if (!count) return []
    return isMobile ? [...categories, ...categories, ...categories] : categories
  }, [isMobile, count])

  // Detect mobile viewport (< 640px)
  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 639px)')
    const handleChange = () => setIsMobile(mediaQuery.matches)

    handleChange()
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  // Position mobile carousel onto the middle clone set on mount/resize
  useEffect(() => {
    const el = trackRef.current
    if (!el || !count) return

    if (isMobile && el.children[count]) {
      isRepositioningRef.current = true
      el.scrollTo({
        left: el.children[count].offsetLeft - el.offsetLeft,
        behavior: 'instant',
      })
      requestAnimationFrame(() => {
        isRepositioningRef.current = false
      })
    } else if (!isMobile) {
      el.scrollTo({ left: 0, behavior: 'instant' })
      setActiveIndex(0)
    }
  }, [isMobile, count])

  // Silently recenter scroll position onto the middle set once a swipe/slide settles
  const normalizeInfinitePosition = useCallback(() => {
    const el = trackRef.current
    if (!el || !isMobile || !count || el.children.length < count * 3) return

    const cards = Array.from(el.children)
    const currentLeft = el.scrollLeft

    let closestRawIdx = 0
    let minDistance = Infinity
    cards.forEach((card, idx) => {
      const distance = Math.abs(card.offsetLeft - el.offsetLeft - currentLeft)
      if (distance < minDistance) {
        minDistance = distance
        closestRawIdx = idx
      }
    })

    // If user or autoplay drifted into the first or third clone set, jump invisibly to middle set
    if (closestRawIdx < count || closestRawIdx >= count * 2) {
      const normalizedIdx = count + (closestRawIdx % count)
      const targetCard = cards[normalizedIdx]
      if (!targetCard) return

      isRepositioningRef.current = true
      el.scrollTo({
        left: targetCard.offsetLeft - el.offsetLeft,
        behavior: 'instant',
      })
      requestAnimationFrame(() => {
        isRepositioningRef.current = false
      })
    }
  }, [isMobile, count])

  const handleScroll = useCallback(() => {
    const el = trackRef.current
    if (!el || !count) return

    const cards = Array.from(el.children)
    if (!cards.length) return

    const currentLeft = el.scrollLeft
    let closestRawIdx = 0
    let minDistance = Infinity

    cards.forEach((card, idx) => {
      const distance = Math.abs(card.offsetLeft - el.offsetLeft - currentLeft)
      if (distance < minDistance) {
        minDistance = distance
        closestRawIdx = idx
      }
    })

    setActiveIndex(closestRawIdx % count)

    if (isMobile && !isRepositioningRef.current) {
      clearTimeout(scrollEndTimerRef.current)
      scrollEndTimerRef.current = setTimeout(normalizeInfinitePosition, 140)
    }
  }, [count, isMobile, normalizeInfinitePosition])

  useEffect(() => {
    return () => clearTimeout(scrollEndTimerRef.current)
  }, [])

  // Advance forward seamlessly on mobile (always moves right, never rewinds)
  const advanceMobileNext = useCallback(() => {
    const el = trackRef.current
    if (!el || !count || el.children.length < count * 3) return

    const cards = Array.from(el.children)
    const currentLeft = el.scrollLeft

    let closestRawIdx = count
    let minDistance = Infinity
    cards.forEach((card, idx) => {
      const distance = Math.abs(card.offsetLeft - el.offsetLeft - currentLeft)
      if (distance < minDistance) {
        minDistance = distance
        closestRawIdx = idx
      }
    })

    const nextRawIdx = closestRawIdx + 1
    const nextCard = cards[nextRawIdx]
    if (!nextCard) return

    el.scrollTo({
      left: nextCard.offsetLeft - el.offsetLeft,
      behavior: 'smooth',
    })
  }, [count])

  // Scroll to a specific real category index (dots or desktop arrows)
  const scrollToSlide = useCallback(
    (targetRealIndex) => {
      const el = trackRef.current
      if (!el || !count) return

      const wrappedIndex = ((targetRealIndex % count) + count) % count
      const domIndex = isMobile ? count + wrappedIndex : wrappedIndex
      const targetCard = el.children[domIndex]
      if (!targetCard) return

      el.scrollTo({
        left: targetCard.offsetLeft - el.offsetLeft,
        behavior: 'smooth',
      })
    },
    [count, isMobile]
  )

  // Automatic infinite slider on mobile
  useEffect(() => {
    if (!isMobile || isPaused || count <= 1) return

    const timer = setInterval(advanceMobileNext, AUTOPLAY_INTERVAL)
    return () => clearInterval(timer)
  }, [isMobile, isPaused, count, advanceMobileNext])

  return (
    <section
      aria-label="Fragrance collections carousel"
      className="relative overflow-hidden bg-[#F8F6F1] py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px]">

        {/* Editorial Header */}
        <div className="px-5 sm:px-8 lg:px-14 mb-8 sm:mb-12 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.26em] text-[#8C6A32]">
              Curated Edit
            </p>

            <h2 className="mt-2 font-serif text-[32px] leading-[1.12] font-normal tracking-[-0.015em] text-[#171512] sm:text-[42px] lg:text-[48px]">
              Our <span className="italic text-[#9C7638]">Collections</span>
            </h2>
          </div>

          {/* High-Contrast Counter + Infinite Desktop Controls */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-[12px] sm:text-[13px] tracking-[0.2em] font-semibold text-[#5E564B]">
              <span className="text-[#171512]">
                {String(activeIndex + 1).padStart(2, '0')}
              </span>
              <span className="text-[#B8AE9B]">/</span>
              <span>{String(count).padStart(2, '0')}</span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollToSlide(activeIndex - 1)}
                aria-label="Previous collection"
                className="flex h-10 w-10 items-center justify-center border border-[#CFC4B0] text-[#171512] transition-colors hover:border-[#171512] hover:bg-[#171512] hover:text-[#F8F6F1] active:scale-95"
              >
                <ChevronLeft size={18} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => scrollToSlide(activeIndex + 1)}
                aria-label="Next collection"
                className="flex h-10 w-10 items-center justify-center border border-[#CFC4B0] text-[#171512] transition-colors hover:border-[#171512] hover:bg-[#171512] hover:text-[#F8F6F1] active:scale-95"
              >
                <ChevronRight size={18} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>

        {/* Full-Bleed Edge-to-Edge Infinite Snap Carousel */}
        <div
          ref={trackRef}
          onScroll={handleScroll}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="flex gap-3.5 sm:gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth px-5 sm:px-8 lg:px-14 scroll-pl-5 sm:scroll-pl-8 lg:scroll-pl-14 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {renderedCategories.map((category, rawIndex) => (
            <motion.div
              key={`${category.id}-${rawIndex}`}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: Math.min((rawIndex % count) * 0.08, 0.24) }}
              className="snap-start shrink-0 w-[80vw] max-w-[340px] sm:max-w-none sm:w-[46%] lg:w-[calc(33.333%-16px)]"
            >
              <Link
                to={`/shop?category=${category.slug}`}
                className="group relative block aspect-[3/4] sm:aspect-[4/5] w-full overflow-hidden bg-[#171512] active:scale-[0.99] transition-transform duration-300"
              >
                {/* Full-Bleed Photography */}
                <img
                  src={category.image}
                  alt={`${category.name} fragrance collection`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
                />

                {/* Top & Bottom Scrims for Guaranteed Legibility */}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(14,12,10,0.52) 0%, rgba(14,12,10,0.08) 32%, rgba(14,12,10,0.55) 62%, rgba(14,12,10,0.94) 100%)',
                  }}
                />

                {/* Top Subtitle Pill */}
                <div className="absolute left-4 top-4 sm:left-6 sm:top-6">
                  <span className="inline-block bg-[#12100D]/65 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.2em] text-[#F2DFBE]">
                    {category.subtitle}
                  </span>
                </div>

                {/* Bottom High-Contrast Editorial Caption */}
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex items-end justify-between gap-3.5">
                  <div className="min-w-0">
                    <h3 className="font-serif text-[27px] sm:text-[33px] leading-[1.1] tracking-[-0.01em] text-white font-normal drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]">
                      {category.name}
                    </h3>

                    <p className="mt-2 line-clamp-2 text-[13px] sm:text-[13.5px] leading-[1.55] font-normal text-[#F3EFEA]/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]">
                      {category.description}
                    </p>
                  </div>

                  <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border border-white/45 bg-[#12100D]/55 backdrop-blur-xs text-white transition-all duration-300 group-hover:border-[#C5A46D] group-hover:bg-[#C5A46D] group-hover:text-[#171512]">
                    <ArrowUpRight size={17} strokeWidth={1.75} />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Footer Bar: Animated Progress + Shop All */}
        <div className="px-5 sm:px-8 lg:px-14 mt-7 sm:mt-10 flex items-center justify-between gap-6">
          {/* Segmented Progress Line */}
          <div className="flex items-center gap-2" role="tablist" aria-label="Select collection">
            {categories.map((category, index) => {
              const isActive = activeIndex === index

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => scrollToSlide(index)}
                  aria-label={`View ${category.name}`}
                  aria-selected={isActive}
                  className="py-2"
                >
                  <span
                    className={`relative block h-[2px] overflow-hidden transition-all duration-300 ${
                      isActive
                        ? 'w-10 sm:w-11 bg-[#CFC5B2]'
                        : 'w-4 bg-[#CFC5B2] hover:bg-[#8C6A32]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        key={`${activeIndex}-${isMobile}-${isPaused}`}
                        className="absolute inset-y-0 left-0 bg-[#171512]"
                        initial={{ width: isMobile && !isPaused ? '0%' : '100%' }}
                        animate={{ width: '100%' }}
                        transition={{
                          duration: isMobile && !isPaused ? AUTOPLAY_INTERVAL / 1000 : 0,
                          ease: 'linear',
                        }}
                      />
                    )}
                  </span>
                </button>
              )
            })}
          </div>

          <Link
            to="/shop"
            className="group inline-flex items-center gap-2 border-b border-[#171512]/40 pb-1 text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.2em] text-[#171512] hover:border-[#8C6A32] hover:text-[#8C6A32] transition-colors"
          >
            <span>Shop All</span>
            <ArrowUpRight
              size={15}
              strokeWidth={1.85}
              className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>

      </div>
    </section>
  )
}