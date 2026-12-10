
import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Heart,
  ShoppingBag,
  Star,
  Check,
  ArrowUpRight,
} from 'lucide-react'
import { toast } from 'sonner'

import { formatPrice } from '../data/mockData'
import useCartStore from '../store/cartstore'
import useWishlistStore from '../store/wishliststore'

export default function ProductCard({ product }) {
  const [added, setAdded] = useState(false)
  const timerRef = useRef(null)

  const addToCart = useCartStore((state) => state.addToCart)

  const toggleWishlist = useWishlistStore(
    (state) => state.toggleWishlist
  )

  const isWishlisted = useWishlistStore((state) =>
    product ? state.items.some((item) => item.id === product.id) : false
  )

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

  const family = scentFamily || fragranceFamily

  const audienceLabel = {
    men: 'For Him',
    women: 'For Her',
    unisex: 'Unisex',
  }[audience?.toLowerCase()] || audience

  const discountPercent =
    oldPrice && oldPrice > price
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : null

  const handleAdd = (e) => {
    e.preventDefault()
    e.stopPropagation()

    if (!inStock || added) return

    addToCart(product, 1)
    setAdded(true)
    toast.success(`${name} added to your bag`)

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

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.45,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative flex min-w-0 flex-col border border-[#E6DEC9] bg-[#FCFBF8] transition-all duration-300 hover:border-[#B18B50]/85 hover:shadow-[0_20px_44px_-20px_rgba(23,21,18,0.18)]"
    >
      {/* Product Image */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFECE4]">
        <Link
          to={`/product/${id}`}
          className="block h-full w-full"
        >
          <img
            src={image}
            alt={`${name}${concentration ? ` - ${concentration}` : ''}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#110F0C]/65 via-[#110F0C]/15 to-transparent" />
        </Link>

        {/* Status Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5 sm:left-3.5 sm:top-3.5">
          {!inStock && (
            <span className="bg-[#171512]/90 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-white">
              Sold Out
            </span>
          )}

          {inStock && isNew && (
            <span className="bg-[#171512] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2]">
              New Arrival
            </span>
          )}

          {inStock && bestseller && (
            <span className="bg-[#C5A46D] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#171512]">
              Bestseller
            </span>
          )}

          {discountPercent && (
            <span className="border border-[#E2DACB] bg-[#F8F6F1]/95 px-2 py-1 text-[9px] font-semibold tracking-widest text-[#8C6A32]">
              -{discountPercent}%
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={
            isWishlisted
              ? `Remove ${name} from wishlist`
              : `Save ${name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition-all duration-300 active:scale-90 sm:right-3.5 sm:top-3.5 sm:h-10 sm:w-10 ${
            isWishlisted
              ? 'border-[#171512] bg-[#171512] text-[#D7BC8D]'
              : 'border-white/70 bg-[#F8F6F1]/90 text-[#171512] hover:border-[#171512] hover:bg-[#171512] hover:text-[#E8D5B2]'
          }`}
        >
          <Heart
            size={16}
            strokeWidth={1.75}
            className={isWishlisted ? 'fill-[#D7BC8D]' : ''}
          />
        </button>

        {/* Fragrance Family */}
        {family && (
          <div className="pointer-events-none absolute bottom-3 left-3 sm:bottom-3.5 sm:left-3.5">
            <span className="inline-block border border-white/15 bg-[#12100D]/75 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.18em] text-[#F2DFBE] backdrop-blur-md">
              {family}
            </span>
          </div>
        )}
      </div>

      {/* Product Information */}
      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-5">
        <div>
          {/* Brand and Rating */}
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="truncate font-semibold uppercase tracking-[0.18em] text-[#8C6A32]">
              {brand || "Fay'sParfique"}
            </span>

            {rating != null && (
              <div
                className="flex shrink-0 items-center gap-1 text-[#171512]"
                aria-label={`Rated ${rating} out of 5`}
              >
                <Star
                  size={11}
                  className="fill-[#C5A46D] text-[#C5A46D]"
                />

                <span className="text-[10px] font-semibold">
                  {Number(rating).toFixed(1)}
                </span>

                {reviewCount > 0 && (
                  <span className="hidden text-[10px] text-[#7A7165] sm:inline">
                    ({reviewCount})
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Product Name */}
          <Link to={`/product/${id}`} className="mt-2 block">
            <h3 className="line-clamp-1 font-serif text-[19px] leading-tight tracking-[-0.015em] text-[#171512] transition-colors group-hover:text-[#9C7638] sm:text-[23px]">
              {name}
            </h3>
          </Link>

          {/* Audience */}
          {audienceLabel && (
            <p className="mt-1.5 text-[9px] font-medium uppercase tracking-[0.16em] text-[#A18454]">
              {audienceLabel}
            </p>
          )}

          {/* Concentration and Size */}
          {(concentration || size) && (
            <p className="mt-1 text-[11px] font-medium tracking-wide text-[#6D6457]">
              {concentration}

              {concentration && size && (
                <span className="mx-1.5 text-[#C5A46D]">·</span>
              )}

              {size && (
                <span className="uppercase">{size}</span>
              )}
            </p>
          )}

          {/* Fragrance Notes */}
          {notes.length > 0 && (
            <p className="mt-3 line-clamp-1 font-serif text-[12px] italic text-[#4C453B] sm:text-[13px]">
              <span className="mr-1.5 font-sans text-[9px] font-semibold uppercase tracking-widest text-[#8C6A32]">
                Notes:
              </span>

              {notes.slice(0, 3).join(' · ')}
            </p>
          )}
        </div>

        {/* Price and Add to Bag */}
        <div className="mt-4 border-t border-[#ECE4D5] pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[15px] font-semibold tracking-tight text-[#171512] sm:text-[17px]">
                {formatPrice(price)}
              </p>

              {oldPrice && oldPrice > price && (
                <p className="mt-1 text-[11px] text-[#8E8477] line-through">
                  {formatPrice(oldPrice)}
                </p>
              )}
            </div>

            <Link
              to={`/product/${id}`}
              aria-label={`View ${name} details`}
              className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#DED5C5] text-[#51483A] transition-all hover:border-[#B18B50] hover:bg-[#B18B50] hover:text-white"
            >
              <ArrowUpRight size={15} />
            </Link>
          </div>

          {/* Add to Bag */}
          <button
            type="button"
            onClick={handleAdd}
            disabled={!inStock}
            className={`mt-4 flex min-h-[42px] w-full items-center justify-center gap-2 text-[9px] font-semibold uppercase tracking-[0.18em] transition-all duration-300 active:scale-[0.98] sm:text-[10px] ${
              !inStock
                ? 'cursor-not-allowed bg-neutral-200 text-neutral-500'
                : added
                  ? 'bg-[#2E5A3E] text-white'
                  : 'bg-[#171512] text-[#E8D5B2] hover:bg-[#C5A46D] hover:text-[#171512]'
            }`}
          >
            {added ? (
              <>
                <Check size={15} strokeWidth={2.2} />
                Added to Bag
              </>
            ) : (
              <>
                <ShoppingBag size={14} strokeWidth={1.75} />
                {inStock ? 'Add to Bag' : 'Unavailable'}
              </>
            )}
          </button>
        </div>
      </div>
    </motion.article>
  )
}
