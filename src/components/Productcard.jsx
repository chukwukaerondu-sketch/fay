import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Heart,
  ShoppingBag,
  Star,
  Check,
  ArrowUpRight,
} from 'lucide-react'
import { toast } from 'sonner'

import useCartStore from '../store/cartstore'
import useWishlistStore from '../store/wishliststore'

const formatPrice = (amount) => {
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return '₦0'
  return `₦${numeric.toLocaleString('en-NG', {
    maximumFractionDigits: 0,
  })}`
}

export default function ProductCard({ product }) {
  const prefersReducedMotion = useReducedMotion()
  const [added, setAdded] = useState(false)
  const [isCtaHovered, setIsCtaHovered] = useState(false)
  const [imgError, setImgError] = useState(false)
  const timerRef = useRef(null)

  const addToCart = useCartStore((state) => state.addToCart)
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist)

  const isWishlisted = useWishlistStore((state) =>
    product ? state.items.some((item) => item.id === product.id) : false
  )

  useEffect(() => {
    setImgError(false)
  }, [product?.id, product?.image])

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  if (!product) return null

  const {
    id,
    slug,
    name,
    brand,
    scentFamily,
    fragranceFamily,
    audience,
    price,
    oldPrice,
    size,
    concentration,
    notes = [],
    image,
    bestseller,
    isNew,
    inStock = true,
    rating,
    reviewCount,
  } = product

  const productUrl = slug ? `/product/${id}/${slug}` : `/product/${id}`
  const family = scentFamily || fragranceFamily
  const bottleSize = size || '100ml'

  const audienceLabel =
    {
      men: 'For Him',
      women: 'For Her',
      unisex: 'Unisex',
    }[audience?.toLowerCase()] || audience

  const hasDiscount =
    oldPrice !== null &&
    oldPrice !== undefined &&
    Number(oldPrice) > Number(price)

  const discountPercent = hasDiscount
    ? Math.round(((Number(oldPrice) - Number(price)) / Number(oldPrice)) * 100)
    : null

  const notesSummary =
    Array.isArray(notes) && notes.length > 0 ? notes.slice(0, 3).join(' · ') : ''

  const handleAdd = (e) => {
    e.preventDefault()
    e.stopPropagation()

    if (!inStock || added) return

    const cartProduct = {
      ...product,
      size: bottleSize,
      selectedSize: product.selectedSize || bottleSize,
    }

    addToCart(cartProduct, 1)
    setAdded(true)

    toast.success(`${name} (${bottleSize}) added to your bag`)

    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }

    timerRef.current = setTimeout(() => {
      setAdded(false)
      timerRef.current = null
    }, 1600)
  }

  const handleWishlist = (e) => {
    e.preventDefault()
    e.stopPropagation()

    toggleWishlist(product)

    if (isWishlisted) {
      toast.success(`${name} removed from wishlist`)
    } else {
      toast.success(`${name} saved to wishlist`)
    }
  }

  const ctaBg = !inStock
    ? '#E5E0D6'
    : added
      ? '#255237'
      : isCtaHovered
        ? '#C5A46D'
        : '#171512'

  const ctaText = !inStock
    ? '#7D7468'
    : added
      ? '#FCFBF8'
      : isCtaHovered
        ? '#171512'
        : '#E8D5B2'

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: 0.4,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative flex h-full min-w-0 flex-col rounded-xs border border-[#E5DEC9] bg-[#FCFBF8] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#B18B50] hover:shadow-[0_18px_40px_-20px_rgba(23,21,18,0.2)]"
    >
      {/* Product Image (fixed 4:5 aspect ratio) */}
      <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden bg-[#EFECE4]">
        <Link
          to={productUrl}
          className="block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B18B50]"
        >
          {image && !imgError ? (
            <img
              src={image}
              alt={`${name}${concentration ? ` - ${concentration}` : ''} - ${bottleSize}`}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#F2ECE1] to-[#E6DFD2] px-3 text-center">
              <span className="font-serif text-2xl italic text-[#9A7A48]">
                {name?.slice(0, 2) || 'FP'}
              </span>
              <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#7A7165]">
                {brand || "Fay'sParfique"}
              </span>
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#110F0C]/65 via-[#110F0C]/15 to-transparent"
          />
        </Link>

        {/* Top-Left Status Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5 sm:left-3 sm:top-3">
          {!inStock && (
            <span className="rounded-xs bg-[#171512]/90 px-2.5 py-1 text-[8.5px] font-semibold uppercase tracking-[0.18em] text-[#FCFBF8] backdrop-blur-xs">
              Sold Out
            </span>
          )}

          {inStock && isNew && (
            <span className="rounded-xs bg-[#171512] px-2.5 py-1 text-[8.5px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2]">
              New Arrival
            </span>
          )}

          {inStock && bestseller && (
            <span className="rounded-xs bg-[#C5A46D] px-2.5 py-1 text-[8.5px] font-semibold uppercase tracking-[0.18em] text-[#171512]">
              Bestseller
            </span>
          )}

          {discountPercent && (
            <span className="rounded-xs border border-[#E2DACB] bg-[#F8F6F1]/95 px-2 py-0.5 text-[9px] font-semibold tabular-nums tracking-wider text-[#8C6A32]">
              -{discountPercent}%
            </span>
          )}
        </div>

        {/* Top-Right Wishlist Button */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={
            isWishlisted
              ? `Remove ${name} from wishlist`
              : `Save ${name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className={`absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full border shadow-xs backdrop-blur-md transition-all duration-200 active:scale-90 sm:right-3 sm:top-3 sm:h-10 sm:w-10 ${
            isWishlisted
              ? 'border-[#171512] bg-[#171512] text-[#E8D5B2]'
              : 'border-white/75 bg-[#F8F6F1]/90 text-[#171512] hover:border-[#171512] hover:bg-[#171512] hover:text-[#E8D5B2]'
          }`}
        >
          <Heart
            size={15}
            strokeWidth={1.75}
            className={isWishlisted ? 'fill-[#E8D5B2]' : ''}
          />
        </button>

        {/* Bottom-Left Scent Family Tag */}
        {family && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 sm:bottom-3 sm:left-3">
            <span className="inline-block rounded-xs border border-white/15 bg-[#12100D]/75 px-2.5 py-1 text-[8.5px] font-medium uppercase tracking-[0.18em] text-[#F2DFBE] backdrop-blur-md">
              {family}
            </span>
          </div>
        )}
      </div>

      {/* Product Information */}
      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4.5">
        <div>
          {/* Brand & Rating */}
          <div className="flex min-h-[16px] items-center justify-between gap-2 text-[9.5px]">
            <span className="truncate font-semibold uppercase tracking-[0.18em] text-[#8C6A32]">
              {brand || "Fay'sParfique"}
            </span>

            {rating != null && Number(rating) > 0 && (
              <div
                className="flex shrink-0 items-center gap-1 text-[#171512] tabular-nums"
                aria-label={`Rated ${Number(rating).toFixed(1)} out of 5`}
              >
                <Star size={11} className="fill-[#C5A46D] text-[#C5A46D]" />
                <span className="text-[10px] font-semibold">
                  {Number(rating).toFixed(1)}
                </span>
                {Number(reviewCount) > 0 && (
                  <span className="hidden text-[10px] text-[#7A7165] sm:inline">
                    ({reviewCount})
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Title */}
          <Link
            to={productUrl}
            className="mt-1.5 block focus:outline-none focus-visible:underline"
          >
            <h3 className="line-clamp-1 font-serif text-[18px] font-normal leading-snug tracking-[-0.015em] text-[#171512] transition-colors group-hover:text-[#9C7638] sm:text-[21px]">
              {name}
            </h3>
          </Link>

          {/* Fixed-height Audience + Concentration & Size Slot */}
          <div className="mt-1.5 flex min-h-[18px] flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-[#6D6457]">
            {audienceLabel && (
              <span className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#A18454]">
                {audienceLabel}
              </span>
            )}

            {audienceLabel && <span className="text-[#CFC4B0]">•</span>}

            <span className="truncate font-medium">
              {concentration && (
                <>
                  {concentration}
                  <span className="mx-1 text-[#B18B50]">·</span>
                </>
              )}
              <span className="uppercase">{bottleSize}</span>
            </span>
          </div>

          {/* Fixed-height Notes Slot so missing notes never shift card height */}
          <div className="mt-2 flex h-[20px] items-center">
            {notesSummary ? (
              <p className="line-clamp-1 font-serif text-[12px] italic text-[#554D42]">
                <span className="mr-1.5 not-italic font-sans text-[8.5px] font-semibold uppercase tracking-[0.16em] text-[#8C6A32]">
                  Notes:
                </span>
                {notesSummary}
              </p>
            ) : (
              <span className="truncate text-[10.5px] text-[#9B9285]">
                Signature fragrance edit
              </span>
            )}
          </div>
        </div>

        {/* Anchored Bottom Price & Add to Bag CTA */}
        <div className="mt-4 border-t border-[#ECE4D5] pt-3">
          <div className="flex min-h-[38px] items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold tabular-nums tracking-tight text-[#171512] sm:text-[16.5px]">
                {formatPrice(price)}
              </p>

              {hasDiscount ? (
                <p className="mt-0.5 text-[11px] tabular-nums text-[#8E8477] line-through">
                  {formatPrice(oldPrice)}
                </p>
              ) : (
                <p
                  aria-hidden="true"
                  className="mt-0.5 text-[11px] opacity-0 select-none"
                >
                   
                </p>
              )}
            </div>

            <Link
              to={productUrl}
              aria-label={`View ${name} details`}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xs border border-[#DED5C5] bg-[#F8F6F1] text-[#51483A] transition-colors hover:border-[#B18B50] hover:bg-[#B18B50] hover:text-[#171512]"
            >
              <ArrowUpRight size={14} />
            </Link>
          </div>

          {/* Add to Bag CTA */}
          <button
            type="button"
            onClick={handleAdd}
            disabled={!inStock}
            onMouseEnter={() => setIsCtaHovered(true)}
            onMouseLeave={() => setIsCtaHovered(false)}
            onFocus={() => setIsCtaHovered(true)}
            onBlur={() => setIsCtaHovered(false)}
            style={{
              backgroundColor: ctaBg,
              color: ctaText,
              borderColor: !inStock
                ? '#DCD5C8'
                : added
                  ? '#255237'
                  : isCtaHovered
                    ? '#C5A46D'
                    : '#171512',
            }}
            className="mt-3 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xs border px-3 text-[9.5px] font-semibold uppercase tracking-[0.18em] transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed sm:text-[10px]"
          >
            {added ? (
              <>
                <Check size={14} strokeWidth={2.2} style={{ color: ctaText }} />
                <span style={{ color: ctaText }}>Added to Bag</span>
              </>
            ) : (
              <>
                <ShoppingBag
                  size={14}
                  strokeWidth={1.75}
                  style={{ color: ctaText }}
                />
                <span style={{ color: ctaText }}>
                  {inStock ? 'Add to Bag' : 'Unavailable'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </motion.article>
  )
}
