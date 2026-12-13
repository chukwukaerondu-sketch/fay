import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
} from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories as fallbackCategories } from '../data/mockData'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'
const AUTOPLAY_INTERVAL = 4200
const REQUEST_TIMEOUT_MS = 20000
const DEFAULT_CATEGORY_IMAGE =
  'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=85'

const lower = (value) => String(value || '').toLowerCase()

async function fetchList(path, key, signal) {
  const res = await fetch(`${API_BASE}/${path}`, {
    headers: { Accept: 'application/json' },
    signal,
  })
  const json = await res.json()
  if (!res.ok || !json?.success || !Array.isArray(json.data?.[key])) {
    throw new Error(`Could not load ${path}`)
  }
  return json.data[key].filter(Boolean)
}

function buildCategories(terms, products) {
  const fallbackBySlug = new Map(
    fallbackCategories.map((item) => [lower(item.slug), item])
  )

  return terms
    .filter((term) => term.slug && term.slug !== 'uncategorized')
    .map((term) => {
      const slug = lower(term.slug)
      // Only borrow copy from the same collection, never an unrelated one.
      const fallback = fallbackBySlug.get(slug)
      const product = products.find(
        (item) =>
          item.image &&
          (lower(item.category) === slug ||
            item.categories?.some?.((value) => lower(value) === slug) ||
            lower(item.scentFamily) === lower(term.name))
      )

      return {
        id: term.id ?? term.slug,
        slug: term.slug,
        name: term.name,
        subtitle: term.subtitle || fallback?.subtitle || 'Signature Edit',
        description:
          term.description ||
          fallback?.description ||
          `Explore ${term.name} scents crafted for daily wear and evening poise.`,
        image: product?.image || fallback?.image || DEFAULT_CATEGORY_IMAGE,
      }
    })
}

export default function Categories() {
  const sectionRef = useRef(null)
  const trackRef = useRef(null)
  const isRepositioningRef = useRef(false)
  const scrollEndTimerRef = useRef(null)
  const activeIndexRef = useRef(0)

  const prefersReducedMotion = useReducedMotion()

  const [categories, setCategories] = useState(fallbackCategories)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isHovered, setIsHovered] = useState(false)
  const [isTouching, setIsTouching] = useState(false)
  const [hasFocus, setHasFocus] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const [isOnScreen, setIsOnScreen] = useState(false)
  const [isSmoothScrolling, setIsSmoothScrolling] = useState(false)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    const loadCategories = async () => {
      try {
        const [terms, products] = await Promise.all([
          fetchList('categories', 'categories', controller.signal),
          // Products only supply thumbnails, so their failure is not fatal.
          fetchList('products', 'products', controller.signal).catch(() => []),
        ])
        const next = buildCategories(terms, products)
        if (active && next.length) setCategories(next)
      } catch {
        // Keep the fallback collections on screen.
      } finally {
        clearTimeout(timeout)
      }
    }

    loadCategories()

    return () => {
      active = false
      clearTimeout(timeout)
      controller.abort()
    }
  }, [])

  const count = categories.length
  const isLooping = count > 1

  // Three copies let the track step forward or backward seamlessly.
  const renderedCategories = useMemo(
    () =>
      isLooping ? [...categories, ...categories, ...categories] : categories,
    [categories, isLooping]
  )
  const firstRealIndex = isLooping ? count : 0

  const getCardLeft = useCallback((rawIndex) => {
    const el = trackRef.current
    const card = el?.children[rawIndex]
    return card ? card.offsetLeft - el.children[0].offsetLeft : null
  }, [])

  const jumpToRawIndex = useCallback(
    (rawIndex) => {
      const left = getCardLeft(rawIndex)
      if (left === null) return

      isRepositioningRef.current = true
      trackRef.current.scrollTo({ left, behavior: 'instant' })
      requestAnimationFrame(() => {
        isRepositioningRef.current = false
      })
    },
    [getCardLeft]
  )

  const findClosestRawIndex = useCallback(() => {
    const el = trackRef.current
    if (!el) return firstRealIndex

    let closest = firstRealIndex
    let minDistance = Infinity

    for (let index = 0; index < el.children.length; index++) {
      const distance = Math.abs(getCardLeft(index) - el.scrollLeft)
      if (distance < minDistance) {
        minDistance = distance
        closest = index
      }
    }

    return closest
  }, [firstRealIndex, getCardLeft])

  // Start on the middle copy, and again whenever the collections change.
  useLayoutEffect(() => {
    jumpToRawIndex(firstRealIndex)
    activeIndexRef.current = 0
    setActiveIndex(0)
  }, [categories, firstRealIndex, jumpToRawIndex])

  // Card widths change with the viewport, so keep the current card aligned.
  useEffect(() => {
    const el = trackRef.current
    if (!el || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() =>
      jumpToRawIndex(firstRealIndex + activeIndexRef.current)
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [firstRealIndex, jumpToRawIndex])

  // Autoplay only while the carousel can actually be seen.
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    let intersecting = typeof IntersectionObserver === 'undefined'
    const update = () => setIsOnScreen(intersecting && !document.hidden)

    let observer
    if (!intersecting) {
      observer = new IntersectionObserver(
        ([entry]) => {
          intersecting = entry.isIntersecting
          update()
        },
        { threshold: 0.25 }
      )
      observer.observe(section)
    }

    update()
    document.addEventListener('visibilitychange', update)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  const handleScroll = () => {
    if (!isLooping || isRepositioningRef.current) return

    const rawIndex = findClosestRawIndex()
    activeIndexRef.current = rawIndex % count
    setActiveIndex(rawIndex % count)

    // Once scrolling settles, hop back to the middle copy unnoticed.
    clearTimeout(scrollEndTimerRef.current)
    scrollEndTimerRef.current = setTimeout(() => {
      setIsSmoothScrolling(false)
      const settled = findClosestRawIndex()
      if (settled < count || settled >= count * 2) {
        jumpToRawIndex(count + (settled % count))
      }
    }, 150)
  }

  useEffect(() => () => clearTimeout(scrollEndTimerRef.current), [])

  const scrollToRawIndex = useCallback(
    (rawIndex) => {
      const left = getCardLeft(rawIndex)
      if (left === null) return

      const el = trackRef.current
      if (Math.abs(el.scrollLeft - left) < 1) return

      setIsSmoothScrolling(!prefersReducedMotion)
      el.scrollTo({
        left,
        behavior: prefersReducedMotion ? 'instant' : 'smooth',
      })
    },
    [getCardLeft, prefersReducedMotion]
  )

  const handleStep = useCallback(
    (direction) => {
      if (!isLooping) return

      const current = findClosestRawIndex()
      const base =
        current < count || current >= count * 2
          ? count + (current % count)
          : current

      if (base !== current) jumpToRawIndex(base)
      requestAnimationFrame(() => scrollToRawIndex(base + direction))
    },
    [count, isLooping, findClosestRawIndex, jumpToRawIndex, scrollToRawIndex]
  )

  const handleSelectDot = (index) => {
    const current = findClosestRawIndex()
    scrollToRawIndex(Math.floor(current / count) * count + index)
  }

  const isPlaying =
    isLooping &&
    isOnScreen &&
    !prefersReducedMotion &&
    !userPaused &&
    !isHovered &&
    !isTouching &&
    !hasFocus

  // One timer per slide keeps it in step with the progress bar.
  useEffect(() => {
    if (!isPlaying) return
    const timer = setTimeout(() => handleStep(1), AUTOPLAY_INTERVAL)
    return () => clearTimeout(timer)
  }, [isPlaying, activeIndex, handleStep])

  if (!count) return null

  return (
    <section
      ref={sectionRef}
      aria-label="Fragrance collections carousel"
      className="relative overflow-hidden bg-[#F8F6F1] py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Editorial Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 px-5 sm:mb-12 sm:px-8 lg:px-14">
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
          onTouchStart={() => setIsTouching(true)}
          onTouchEnd={() => setIsTouching(false)}
          onTouchCancel={() => setIsTouching(false)}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setIsHovered(true)
          }}
          onPointerLeave={() => setIsHovered(false)}
          onFocus={() => setHasFocus(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setHasFocus(false)
          }}
          className={`flex gap-3.5 overflow-x-auto px-5 scroll-pl-5 sm:gap-6 sm:px-8 sm:scroll-pl-8 lg:px-14 lg:scroll-pl-14 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
            isSmoothScrolling ? 'snap-none' : 'snap-x snap-mandatory'
          }`}
        >
          {renderedCategories.map((category, rawIndex) => {
            const isClone = isLooping && Math.floor(rawIndex / count) !== 1

            return (
              <div
                key={`${category.id}-${rawIndex}`}
                aria-hidden={isClone || undefined}
                className="w-[82vw] max-w-[340px] shrink-0 snap-start sm:w-[46%] sm:max-w-none lg:w-[calc(33.333%-16px)]"
              >
                <Link
                  to={`/shop?category=${encodeURIComponent(category.slug)}`}
                  tabIndex={isClone ? -1 : undefined}
                  className="group relative block aspect-[3/4] w-full overflow-hidden bg-[#171512] transition-transform duration-300 active:scale-[0.99] sm:aspect-[4/5]"
                >
                  <img
                    src={category.image || DEFAULT_CATEGORY_IMAGE}
                    alt={`${category.name} fragrance collection`}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (e.currentTarget.src !== DEFAULT_CATEGORY_IMAGE) {
                        e.currentTarget.src = DEFAULT_CATEGORY_IMAGE
                      }
                    }}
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
              </div>
            )
          })}
        </div>

        {/* Footer Bar: Animated Progress + Shop All */}
        <div className="mt-7 flex items-center justify-between gap-6 px-5 sm:mt-10 sm:px-8 lg:px-14">
          <div
            className="flex min-w-0 flex-wrap items-center gap-2"
            role="group"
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
                  aria-current={isActive ? 'true' : undefined}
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
                        key={`${activeIndex}-${isPlaying}`}
                        className="absolute inset-y-0 left-0 bg-[#171512]"
                        initial={{ width: isPlaying ? '0%' : '100%' }}
                        animate={{ width: '100%' }}
                        transition={{
                          duration: isPlaying ? AUTOPLAY_INTERVAL / 1000 : 0,
                          ease: 'linear',
                        }}
                      />
                    )}
                  </span>
                </button>
              )
            })}

            {isLooping && !prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setUserPaused((value) => !value)}
                aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}
                className="ml-1 flex h-8 w-8 items-center justify-center text-[#5E564B] transition-colors hover:text-[#171512]"
              >
                {userPaused ? <Play size={14} /> : <Pause size={14} />}
              </button>
            )}
          </div>

          <Link
            to="/shop"
            className="group inline-flex shrink-0 items-center gap-2 border-b border-[#171512]/40 pb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#171512] transition-colors hover:border-[#8C6A32] hover:text-[#8C6A32] sm:text-[12px]"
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