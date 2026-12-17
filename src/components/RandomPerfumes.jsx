import { useState, useMemo, useCallback, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Shuffle, Sparkles, ArrowRight } from 'lucide-react'

import ProductCard from './Productcard'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'
const SAMPLE_COUNT = 10

function pickRandomPerfumes(list, count = SAMPLE_COUNT) {
  if (!Array.isArray(list) || list.length === 0) return []

  const copy = [...list]

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }

  return copy.slice(0, Math.min(count, copy.length))
}

export default function RandomPerfumes({
  onAddToCart,
  onToggleWishlist,
  wishlistIds = [],
  count = SAMPLE_COUNT,
}) {
  const [products, setProducts] = useState([])
  const [selectedFamily, setSelectedFamily] = useState('All')
  const [shuffleCount, setShuffleCount] = useState(1)
  const [isShuffleHovered, setIsShuffleHovered] = useState(false)
  const [isSpinning, setIsSpinning] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const prefersReducedMotion = useReducedMotion()

  const loadProducts = useCallback(async () => {
    setIsLoading(true)
    setError('')

    try {
      const res = await fetch(`${API_BASE}/products`, {
        method: 'GET',
        // No Content-Type on a GET: it forces a CORS preflight request
        // that some hosts and security plugins block.
        headers: { Accept: 'application/json' },
      })

      const json = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(
          json?.data?.message ||
          json?.message ||
          `Unable to load products (${res.status})`
        )
      }

      if (!json?.success || !Array.isArray(json?.data?.products)) {
        throw new Error(
          json?.data?.message || 'Invalid product response from API.'
        )
      }

      const normalized = json.data.products.map((item) => ({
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

      setProducts(normalized)
      setShuffleCount((prev) => prev + 1)
    } catch (err) {
      console.error('Random perfumes API error:', err)
      setProducts([])
      setError(err.message || 'Unable to load fragrances.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  const availableFamilies = useMemo(() => {
    const unique = Array.from(
      new Set(products.map((item) => item.scentFamily).filter(Boolean))
    )

    return ['All', ...unique]
  }, [products])

  const pool = useMemo(() => {
    if (selectedFamily === 'All') return products

    return products.filter(
      (item) => item.scentFamily === selectedFamily
    )
  }, [products, selectedFamily])

  const randomScents = useMemo(() => {
    void shuffleCount
    return pickRandomPerfumes(pool, count)
  }, [pool, count, shuffleCount])

  const handleReshuffle = useCallback(() => {
    setShuffleCount((prev) => prev + 1)
    setIsSpinning(true)

    setTimeout(() => setIsSpinning(false), 360)
  }, [])

  const handleSelectFamily = useCallback((family) => {
    setSelectedFamily(family)
    setShuffleCount((prev) => prev + 1)
  }, [])

  return (
    <section
      aria-labelledby="random-perfumes-heading"
      className="bg-[#F8F6F1] px-4 py-12 font-sans text-[#171512] antialiased sm:px-8 sm:py-16 lg:px-14"
    >
      <div className="mx-auto max-w-[1440px]">

        {/* Section Header */}
        <div className="mb-6 flex flex-col justify-between gap-5 border-b border-[#E8E1D6] pb-6 md:flex-row md:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2.5">
              <span className="h-px w-6 bg-[#B18B50]" />

              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
                <Sparkles size={12} />
                <span>Curated Discovery · Mix #{shuffleCount}</span>
              </span>
            </div>

            <h2
              id="random-perfumes-heading"
              className="font-serif text-[30px] font-normal leading-[1.1] tracking-[-0.02em] text-[#171512] sm:text-[40px]"
            >
              {randomScents.length} Random Fragrances
              <span className="ml-1 italic text-[#B18B50]">.</span>
            </h2>

            <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-[#6E665B]">
              Really nice fragrances at affordable prices with swift delivery.
              Shuffle for a fresh mix or filter by scent family.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleReshuffle}
              disabled={isLoading || products.length === 0}
              onMouseEnter={() => setIsShuffleHovered(true)}
              onMouseLeave={() => setIsShuffleHovered(false)}
              onFocus={() => setIsShuffleHovered(true)}
              onBlur={() => setIsShuffleHovered(false)}
              style={{
                backgroundColor: isShuffleHovered ? '#B18B50' : '#171512',
                color: isShuffleHovered ? '#171512' : '#E8D5B2',
              }}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 px-5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Shuffle
                size={14}
                style={{
                  color: isShuffleHovered ? '#171512' : '#E8D5B2',
                }}
                className={`transition-transform duration-300 ${
                  isSpinning ? 'rotate-180' : ''
                }`}
              />

              <span
                style={{
                  color: isShuffleHovered ? '#171512' : '#E8D5B2',
                }}
                className="whitespace-nowrap"
              >
                Shuffle {Math.min(count, pool.length)}
                {' '}Scents
              </span>
            </button>

            <Link
              to="/shop"
              className="inline-flex min-h-[42px] items-center gap-1.5 border border-[#DDD4C6] bg-[#FCFBF8] px-4 text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#171512] transition-colors hover:border-[#B18B50]"
            >
              <span>View Full Shop</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {/* Scent Family Filters */}
        {!isLoading && !error && availableFamilies.length > 1 && (
          <div
            role="tablist"
            aria-label="Randomize by scent family"
            className="mb-8 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {availableFamilies.map((family) => {
              const active = selectedFamily === family

              return (
                <button
                  key={family}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectFamily(family)}
                  className={`relative min-h-[34px] shrink-0 rounded-full border px-3.5 py-1 text-[11px] transition-colors ${
                    active
                      ? 'border-[#171512] font-medium text-[#E8D5B2]'
                      : 'border-[#E4DDD1] bg-[#FCFBF8] text-[#5C5347] hover:border-[#B18B50] hover:text-[#171512]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activeRandomFamilyPill"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-[#171512]"
                    />
                  )}

                  <span className="relative z-10">{family}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex min-h-[240px] flex-col items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E8E1D6] border-t-[#B18B50]" />

            <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.18em] text-[#8A8175]">
              Loading fragrances...
            </p>
          </div>
        )}

        {/* API Error State */}
        {!isLoading && error && (
          <div className="border border-[#E8E1D6] bg-[#FCFBF8] px-6 py-14 text-center">
            <p className="font-serif text-xl text-[#171512]">
              Unable to load fragrances.
            </p>

            <p className="mt-2 text-sm text-[#8A8175]">
              {error}
            </p>

            <button
              type="button"
              onClick={loadProducts}
              className="mt-5 inline-flex min-h-[40px] items-center justify-center bg-[#171512] px-5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#E8D5B2]"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && randomScents.length === 0 && (
          <div className="border border-[#E8E1D6] bg-[#FCFBF8] px-6 py-14 text-center">
            <p className="font-serif text-xl text-[#171512]">
              No fragrances found for this selection.
            </p>

            {selectedFamily !== 'All' && (
              <button
                type="button"
                onClick={() => handleSelectFamily('All')}
                className="mt-4 inline-flex min-h-[40px] items-center justify-center border border-[#171512] bg-[#171512] px-5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#E8D5B2]"
              >
                Show All Families
              </button>
            )}
          </div>
        )}

        {/* Products Grid */}
        {!isLoading && !error && randomScents.length > 0 && (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedFamily}-${shuffleCount}`}
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 10 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, y: -8 }
              }
              transition={{
                duration: 0.25,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-11 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4"
            >
              {randomScents.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, y: 12 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.28,
                    delay: index < 10 ? index * 0.025 : 0,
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
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </section>
  )
}