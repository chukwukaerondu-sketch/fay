import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  useReducedMotion,
  useAnimationFrame,
  useMotionValue,
} from 'framer-motion'
import { Sparkles, ArrowRight, Pause, Play, Gauge } from 'lucide-react'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'

const formatNGN = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)

function SellerSlideCard({ product, rank }) {
  const targetUrl = product.slug
    ? `/product/${product.id}/${product.slug}`
    : `/product/${product.id}`

  const hasDiscount =
    product.oldPrice !== null &&
    product.oldPrice !== undefined &&
    Number(product.oldPrice) > Number(product.price)

  return (
    <Link
      to={targetUrl}
      draggable={false}
      className="group relative block w-[216px] shrink-0 select-none rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B18B50] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6F1] sm:w-[256px] lg:w-[288px]"
    >
      <article className="relative aspect-[3/4] w-full overflow-hidden rounded-sm border border-[#E3DAC8] bg-[#EFEAE0] shadow-[0_12px_30px_-20px_rgba(23,21,18,0.4)] transition-all duration-500 ease-out group-hover:-translate-y-1.5 group-hover:border-[#B18B50] group-hover:shadow-[0_22px_42px_-18px_rgba(23,21,18,0.48)]">
        {/* Inner hairline gold accent frame on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 z-10 rounded-xs border border-[#E8D5B2]/0 transition-all duration-500 group-hover:border-[#E8D5B2]/35"
        />

        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            draggable={false}
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#F1EBE0] to-[#E5DDD0] px-4 text-center">
            <span className="font-serif text-3xl italic text-[#9A7A48]">
              {product.name?.slice(0, 2) || 'FP'}
            </span>
            <span className="mt-2 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#7A7165]">
              Fay'sParfique
            </span>
          </div>
        )}

        {/* Editorial gradient scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141210]/88 via-[#141210]/20 to-transparent opacity-90 transition-opacity duration-300 group-hover:opacity-100"
        />

        {/* Top row: Rank pill */}
        <div className="absolute left-3 top-3 z-20 flex items-center gap-1.5 rounded-full border border-[#E8D5B2]/25 bg-[#171512]/80 px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#E8D5B2] backdrop-blur-xs">
          <span className="font-serif italic text-[11px] text-[#C5A46D]">
            #{rank}
          </span>
          <span>Bestseller</span>
        </div>

        {/* Bottom overlay details */}
        <div className="absolute inset-x-0 bottom-0 z-20 p-3.5 text-[#FCFBF8] sm:p-4">
          <h3 className="truncate font-serif text-[17.5px] font-normal leading-snug tracking-[-0.01em] text-[#FCFBF8] transition-colors duration-300 group-hover:text-[#F3E5CA] sm:text-[19.5px]">
            {product.name}
          </h3>

          <div className="mt-1.5 flex items-baseline justify-between gap-2 border-t border-[#FCFBF8]/15 pt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-[12.5px] font-semibold tabular-nums text-[#E8D5B2] sm:text-[13.5px]">
                {formatNGN(product.price)}
              </span>

              {hasDiscount && (
                <span className="text-[10.5px] tabular-nums text-[#CFC5B4]/70 line-through">
                  {formatNGN(product.oldPrice)}
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#E8D5B2]/90 transition-all duration-300 group-hover:translate-x-1 group-hover:text-[#C5A46D]">
              <span>Discover</span>
              <ArrowRight size={11} />
            </span>
          </div>
        </div>
      </article>
    </Link>
  )
}

export default function TopSellers({ limit = 8 }) {
  const prefersReducedMotion = useReducedMotion()
  const [sellers, setSellers] = useState([])
  const [loading, setLoading] = useState(true)
  const [isPaused, setIsPaused] = useState(false)
  const [isInteracting, setIsInteracting] = useState(false)
  const [speedMode, setSpeedMode] = useState('calm') // 'calm' | 'brisk'
  const [isShopAllHovered, setIsShopAllHovered] = useState(false)

  const viewportRef = useRef(null)
  const trackRef = useRef(null)
  const x = useMotionValue(0)
  const halfWidthRef = useRef(0)

  useEffect(() => {
    let active = true

    const fetchTopSellers = async () => {
      setLoading(true)
      try {
        // Omitting Content-Type on GET prevents a CORS OPTIONS preflight request
        const res = await fetch(
          `${API_BASE}/top-sellers?limit=${encodeURIComponent(limit)}`,
          {
            method: 'GET',
          }
        )
        const json = await res.json().catch(() => null)
        if (
          active &&
          res.ok &&
          json?.success &&
          Array.isArray(json?.data?.products)
        ) {
          const normalized = json.data.products.map((item) => ({
            ...item,
            price: Number(item.price) || 0,
            oldPrice:
              item.oldPrice !== null && item.oldPrice !== undefined
                ? Number(item.oldPrice)
                : null,
          }))
          setSellers(normalized)
        }
      } catch {
        if (active) {
          setSellers([])
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchTopSellers()
    return () => {
      active = false
    }
  }, [limit])

  const loopedSellers = useMemo(() => {
    if (sellers.length === 0) return []
    const base = sellers.length < 4 ? [...sellers, ...sellers] : sellers
    return [...base, ...base]
  }, [sellers])

  const measureTrack = useCallback(() => {
    if (!trackRef.current) return
    const totalScrollWidth = trackRef.current.scrollWidth
    halfWidthRef.current = totalScrollWidth / 2
  }, [])

  useEffect(() => {
    measureTrack()
    if (!trackRef.current || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => {
      measureTrack()
    })
    observer.observe(trackRef.current)
    return () => observer.disconnect()
  }, [loopedSellers.length, measureTrack])

  useAnimationFrame((_, delta) => {
    if (prefersReducedMotion || isPaused || isInteracting) return
    const halfWidth = halfWidthRef.current
    if (!halfWidth || halfWidth <= 0) return

    const pixelsPerSecond = speedMode === 'brisk' ? 54 : 30
    const step = (pixelsPerSecond * delta) / 1000
    let next = x.get() - step

    if (next <= -halfWidth) {
      next += halfWidth
    } else if (next > 0) {
      next -= halfWidth
    }

    x.set(next)
  })

  if (!loading && sellers.length === 0) {
    return null
  }

  const shopAllBg = isShopAllHovered ? '#B18B50' : '#171512'
  const shopAllFg = isShopAllHovered ? '#171512' : '#E8D5B2'

  return (
    <section
      aria-labelledby="top-sellers-heading"
      className="relative overflow-hidden border-t border-[#E8E0D2] bg-[#F8F6F1] py-12 sm:py-16 lg:py-20"
    >
      {/* Subtle warm ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-[#C5A46D]/[0.06] blur-3xl"
      />

      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-14">
        {/* Editorial Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFD1] pb-5 sm:flex-row sm:items-end sm:pb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
              <Sparkles size={11} />
              <span>Signature Favorites</span>
            </div>

            <h2
              id="top-sellers-heading"
              className="mt-1.5 font-serif text-[28px] font-normal leading-[1.08] tracking-[-0.02em] text-[#171512] sm:text-[38px]"
            >
              Top Sellers<span className="ml-1 italic text-[#B18B50]">.</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end sm:gap-3">
            {!loading && sellers.length > 1 && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2DACB] bg-[#FCFBF8] p-1 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setIsPaused((prev) => !prev)}
                  aria-label={
                    isPaused
                      ? 'Resume top sellers autoplay'
                      : 'Pause top sellers autoplay'
                  }
                  className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#171512] transition-colors hover:bg-[#F2ECE0]"
                >
                  {isPaused ? <Play size={11} /> : <Pause size={11} />}
                  <span>{isPaused ? 'Play' : 'Pause'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSpeedMode((prev) => (prev === 'calm' ? 'brisk' : 'calm'))
                  }
                  aria-label="Toggle marquee speed"
                  className="inline-flex h-7 items-center gap-1 rounded-full border border-transparent px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7165] transition-colors hover:border-[#E2DACB] hover:text-[#171512]"
                >
                  <Gauge size={11} className="text-[#9A7A48]" />
                  <span>{speedMode === 'calm' ? '1x' : '1.8x'}</span>
                </button>
              </div>
            )}

            <Link
              to="/shop?sort=bestselling"
              onMouseEnter={() => setIsShopAllHovered(true)}
              onMouseLeave={() => setIsShopAllHovered(false)}
              onFocus={() => setIsShopAllHovered(true)}
              onBlur={() => setIsShopAllHovered(false)}
              style={{
                backgroundColor: shopAllBg,
                borderColor: shopAllBg,
                color: shopAllFg,
              }}
              className="group/link inline-flex min-h-[36px] items-center gap-2 rounded-full border px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200"
            >
              <span style={{ color: shopAllFg }}>Shop All</span>
              <ArrowRight
                size={13}
                style={{ color: shopAllFg }}
                className="transition-transform duration-200 group-hover/link:translate-x-0.5"
              />
            </Link>
          </div>
        </div>
      </div>

      {/* Seamless Infinite Marquee */}
      {loading ? (
        <div className="mx-auto mt-7 flex max-w-[1440px] gap-4 overflow-hidden px-4 sm:mt-9 sm:gap-5 sm:px-8 lg:px-14">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[3/4] w-[216px] shrink-0 animate-pulse rounded-sm border border-[#E6DFD1] bg-[#EAE3D5] sm:w-[256px] lg:w-[288px]"
            />
          ))}
        </div>
      ) : (
        <div
          ref={viewportRef}
          className="relative mt-7 sm:mt-9"
          onMouseEnter={() => setIsInteracting(true)}
          onMouseLeave={() => setIsInteracting(false)}
          onTouchStart={() => setIsInteracting(true)}
          onTouchEnd={() => {
            window.setTimeout(() => setIsInteracting(false), 1200)
          }}
        >
          {/* Left & Right Edge Vignettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-20 hidden w-12 bg-gradient-to-r from-[#F8F6F1] to-transparent sm:block lg:w-20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-20 hidden w-12 bg-gradient-to-l from-[#F8F6F1] to-transparent sm:block lg:w-20"
          />

          <div className="overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <motion.div
              ref={trackRef}
              style={{ x }}
              className="flex w-max gap-4 px-4 sm:gap-5 sm:px-8 lg:px-14"
            >
              {loopedSellers.map((product, index) => {
                const half = loopedSellers.length / 2
                const rank = (index % (sellers.length || 1)) + 1
                return (
                  <SellerSlideCard
                    key={`${product.id}-${index < half ? 'a' : 'b'}-${index}`}
                    product={product}
                    rank={rank}
                  />
                )
              })}
            </motion.div>
          </div>
        </div>
      )}
    </section>
  )
}
