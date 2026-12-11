import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories as fallbackCategories } from '../data/mockData'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'
const AUTOPLAY_INTERVAL = 4200
const DEFAULT_CATEGORY_IMAGE =
  'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=85'

export default function Categories() {
  const trackRef = useRef(null)
  const isRepositioningRef = useRef(false)
  const isProgrammaticScrollRef = useRef(false)
  const scrollEndTimerRef = useRef(null)
  const programmaticTimerRef = useRef(null)

  const prefersReducedMotion = useReducedMotion()

  const [categories, setCategories] = useState(fallbackCategories)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isSmoothScrolling, setIsSmoothScrolling] = useState(false)

  useEffect(() => {
    let active = true

    const loadCategories = async () => {
      try {
        const [catRes, prodRes] = await Promise.all([
          fetch(`${API_BASE}/categories`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
          }),
          fetch(`${API_BASE}/products`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
          }),
        ])

        const catJson = await catRes.json().catch(() => null)
        if (
          !active ||
          !catRes.ok ||
          !catJson?.success ||
          !Array.isArray(catJson?.data?.categories)
        ) {
          return
        }

        const apiCats = catJson.data.categories.filter(
          (c) => c?.slug && c.slug !== 'uncategorized'
        )
        if (!apiCats.length) return

        let liveProducts = []
        if (prodRes.ok) {
          const prodJson = await prodRes.json().catch(() => null)
          if (prodJson?.success && Array.isArray(prodJson?.data?.products)) {
            liveProducts = prodJson.data.products
          }
        }

        const fallbackBySlug = new Map(
          fallbackCategories.map((fc) => [fc.slug?.toLowerCase(), fc])
        )

        const merged = apiCats.map((term, idx) => {
          const slugKey = String(term.slug || '').toLowerCase()
          const matchedFallback =
            fallbackBySlug.get(slugKey) ||
            fallbackCategories[idx % fallbackCategories.length]

          const matchingProduct = liveProducts.find(
            (p) =>
              p.image &&
              (p.category?.toLowerCase() === slugKey ||
                p.scentFamily?.toLowerCase() === String(term.name || '').toLowerCase())
          )

          return {
            id: term.id ?? idx + 1,
            slug: term.slug,
            name: term.name,
            subtitle:
              term.subtitle ||
              matchedFallback?.subtitle ||
              'Signature Edit',
            description:
              term.description ||
              matchedFallback?.description ||
              `Explore ${term.name} scents crafted for daily wear and evening poise.`,
            image:
              matchingProduct?.image ||
              matchedFallback?.image ||
              DEFAULT_CATEGORY_IMAGE,
          }
        })

        setCategories(merged)
        setActiveIndex(0)
      } catch {
        // Keep fallbackCategories on network failure.
      }
    }

    loadCategories()

    return () => {
      active = false
    }
  }, [])

  const count = categories.length

  // Triple items so both mobile and desktop can step forward or backward seamlessly
  const renderedCategories = useMemo(() => {
    if (!count) return []
    return [...categories, ...categories, ...categories]
  }, [count])

  const jumpToRawIndex = useCallback((rawIdx) => {
    const el = trackRef.current
    if (!el || !el.children[rawIdx]) return

    isRepositioningRef.current = true
    el.scrollTo({
      left: el.children[rawIdx].offsetLeft - el.offsetLeft,
      behavior: 'instant',
    })
    requestAnimationFrame(() => {
      isRepositioningRef.current = false
    })
  }, [])

  // Start on the middle copy so both directions have room to loop smoothly
  useEffect(() => {
    if (!count) return
    jumpToRawIndex(count)
    setActiveIndex(0)
  }, [count, jumpToRawIndex])

  const findClosestRawIndex = useCallback(() => {
    const el = trackRef.current
    if (!el || !el.children.length) return count

    const currentLeft = el.scrollLeft
    let closestIdx = count
    let minDistance = Infinity

    Array.from(el.children).forEach((card, idx) => {
      const distance = Math.abs(card.offsetLeft - el.offsetLeft - currentLeft)
      if (distance < minDistance) {
        minDistance = distance
        closestIdx = idx
      }
    })

    return closestIdx
  }, [count])

  const normalizeInfinitePosition = useCallback(() => {
    if (!count) return
    const closestRawIdx = findClosestRawIndex()

    if (closestRawIdx < count || closestRawIdx >= count * 2) {
      const normalizedIdx = count + (closestRawIdx % count)
      jumpToRawIndex(normalizedIdx)
    }
  }, [count, findClosestRawIndex, jumpToRawIndex])

  const handleScroll = useCallback(() => {
    if (!count || isRepositioningRef.current) return

    const closestRawIdx = findClosestRawIndex()
    setActiveIndex(closestRawIdx % count)

    clearTimeout(scrollEndTimerRef.current)
    scrollEndTimerRef.current = setTimeout(() => {
      isProgrammaticScrollRef.current = false
      setIsSmoothScrolling(false)
      normalizeInfinitePosition()
    }, 150)
  }, [count, findClosestRawIndex, normalizeInfinitePosition])

  useEffect(() => {
    return () => {
      clearTimeout(scrollEndTimerRef.current)
      clearTimeout(programmaticTimerRef.current)
    }
  }, [])

  const scrollToRawIndex = useCallback(
    (targetRawIdx, instant = false) => {
      const el = trackRef.current
      if (!el || !count) return

      const maxIdx = count * 3 - 1
      const clampedIdx = Math.max(0, Math.min(maxIdx, targetRawIdx))
      const targetCard = el.children[clampedIdx]
      if (!targetCard) return

      isProgrammaticScrollRef.current = !instant
      setIsSmoothScrolling(!instant)

      el.scrollTo({
        left: targetCard.offsetLeft - el.offsetLeft,
        behavior: instant ? 'instant' : 'smooth',
      })

      clearTimeout(programmaticTimerRef.current)
      programmaticTimerRef.current = setTimeout(() => {
        isProgrammaticScrollRef.current = false
        setIsSmoothScrolling(false)
        normalizeInfinitePosition()
      }, 650)
    },
    [count, normalizeInfinitePosition]
  )

  const handleStep = useCallback(
    (direction) => {
      if (!count) return
      const currentRawIdx = findClosestRawIndex()
      const baseIdx =
        currentRawIdx < count || currentRawIdx >= count * 2
          ? count + (currentRawIdx % count)
          : currentRawIdx

      if (baseIdx === currentRawIdx) {
        scrollToRawIndex(currentRawIdx + direction, prefersReducedMotion)
      } else {
        jumpToRawIndex(baseIdx)
        requestAnimationFrame(() => {
          scrollToRawIndex(baseIdx + direction, prefersReducedMotion)
        })
      }
    },
    [count, findClosestRawIndex, scrollToRawIndex, prefersReducedMotion, jumpToRawIndex]
  )

  const handleSelectDot = useCallback(
    (targetRealIndex) => {
      if (!count) return
      const wrapped = ((targetRealIndex % count) + count) % count
      const currentRawIdx = findClosestRawIndex()
      const currentCopyOffset = Math.floor(currentRawIdx / count) * count
      const candidateRawIdx = currentCopyOffset + wrapped

      if (candidateRawIdx >= 0 && candidateRawIdx < count * 3) {
        scrollToRawIndex(candidateRawIdx, prefersReducedMotion)
      } else {
        const middleIdx = count + wrapped
        jumpToRawIndex(middleIdx)
      }
    },
    [count, findClosestRawIndex, scrollToRawIndex, prefersReducedMotion, jumpToRawIndex]
  )

  useEffect(() => {
    if (isPaused || prefersReducedMotion || count <= 1) return

    const timer = setInterval(() => {
      if (!isProgrammaticScrollRef.current) {
        handleStep(1)
      }
    }, AUTOPLAY_INTERVAL)

    return () => clearInterval(timer)
  }, [isPaused, prefersReducedMotion, count, handleStep])

  return (
    <section
      aria-label="Fragrance collections carousel"
      className="relative overflow-hidden bg-[#F8F6F1] py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Editorial Header */}
        <div className="mb-8 flex items-end justify-between gap-4 px-5 sm:mb-12 sm:px-8 lg:px-14">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#8C6A32] sm:text-[12px]">
              Curated Edit
            </p>

            <h2 className="mt-2 font-serif text-[32px] font-normal leading-[1.12] tracking-[-0.015em] text-[#171512] sm:text-[42px] lg:text-[48px]">
              Our <span className="italic text-[#9C7638]">Collections</span>
            </h2>
          </div>

          {/* Counter + Arrow Controls */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.2em] text-[#5E564B] sm:text-[13px]">
              <span className="text-[#171512]">
                {String(activeIndex + 1).padStart(2, '0')}
              </span>
              <span className="text-[#B8AE9B]">/</span>
              <span>{String(count).padStart(2, '0')}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous collection"
                className="flex h-10 w-10 items-center justify-center border border-[#CFC4B0] text-[#171512] transition-colors hover:border-[#171512] hover:bg-[#171512] hover:text-[#F8F6F1] active:scale-95"
              >
                <ChevronLeft size={18} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => handleStep(1)}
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
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={() => setIsPaused(false)}
          className={`flex gap-3.5 overflow-x-auto px-5 scroll-pl-5 sm:gap-6 sm:px-8 sm:scroll-pl-8 lg:px-14 lg:scroll-pl-14 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
            isSmoothScrolling ? 'snap-none' : 'snap-x snap-mandatory'
          }`}
        >
          {renderedCategories.map((category, rawIndex) => (
            <motion.div
              key={`${category.id}-${rawIndex}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.5,
                delay: Math.min((rawIndex % count) * 0.08, 0.24),
              }}
              className="w-[82vw] max-w-[340px] shrink-0 snap-start sm:w-[46%] sm:max-w-none lg:w-[calc(33.333%-16px)]"
            >
              <Link
                to={`/shop?category=${category.slug}`}
                className="group relative block aspect-[3/4] w-full overflow-hidden bg-[#171512] transition-transform duration-300 active:scale-[0.99] sm:aspect-[4/5]"
              >
                <img
                  src={category.image}
                  alt={`${category.name} fragrance collection`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
                />

                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(14,12,10,0.52) 0%, rgba(14,12,10,0.08) 32%, rgba(14,12,10,0.55) 62%, rgba(14,12,10,0.94) 100%)',
                  }}
                />

                <div className="absolute left-4 top-4 sm:left-6 sm:top-6">
                  <span className="inline-block border border-white/15 bg-[#12100D]/65 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-[#F2DFBE] backdrop-blur-md sm:text-[11px]">
                    {category.subtitle}
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3.5 p-5 sm:p-7">
                  <div className="min-w-0">
                    <h3 className="font-serif text-[27px] font-normal leading-[1.1] tracking-[-0.01em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] sm:text-[33px]">
                      {category.name}
                    </h3>

                    <p className="mt-2 line-clamp-2 text-[13px] font-normal leading-[1.55] text-[#F3EFEA]/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)] sm:text-[13.5px]">
                      {category.description}
                    </p>
                  </div>

                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/45 bg-[#12100D]/55 text-white backdrop-blur-xs transition-all duration-300 group-hover:border-[#C5A46D] group-hover:bg-[#C5A46D] group-hover:text-[#171512] sm:h-11 sm:w-11">
                    <ArrowUpRight size={17} strokeWidth={1.75} />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Footer Bar: Animated Progress + Shop All */}
        <div className="mt-7 flex items-center justify-between gap-6 px-5 sm:mt-10 sm:px-8 lg:px-14">
          <div
            className="flex items-center gap-2"
            role="tablist"
            aria-label="Select collection"
          >
            {categories.map((category, index) => {
              const isActive = activeIndex === index

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handleSelectDot(index)}
                  aria-label={`View ${category.name}`}
                  aria-selected={isActive}
                  className="py-2"
                >
                  <span
                    className={`relative block h-[2px] overflow-hidden transition-all duration-300 ${
                      isActive
                        ? 'w-10 bg-[#CFC5B2] sm:w-11'
                        : 'w-4 bg-[#CFC5B2] hover:bg-[#8C6A32]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        key={`${activeIndex}-${isPaused}-${prefersReducedMotion}`}
                        className="absolute inset-y-0 left-0 bg-[#171512]"
                        initial={{
                          width: !isPaused && !prefersReducedMotion ? '0%' : '100%',
                        }}
                        animate={{ width: '100%' }}
                        transition={{
                          duration:
                            !isPaused && !prefersReducedMotion
                              ? AUTOPLAY_INTERVAL / 1000
                              : 0,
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
            className="group inline-flex items-center gap-2 border-b border-[#171512]/40 pb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#171512] transition-colors hover:border-[#8C6A32] hover:text-[#8C6A32] sm:text-[12px]"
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