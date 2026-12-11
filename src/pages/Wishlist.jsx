import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Heart,
  ShoppingBag,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Check,
} from 'lucide-react'
import { toast } from 'sonner'

import useWishlistStore from '../store/wishliststore'
import useCartStore from '../store/cartstore'
import { formatPrice } from '../data/mockData'

function DarkActionLink({
  to,
  children,
  className = '',
  iconLeft = null,
  iconRight = null,
}) {
  const [hovered, setHovered] = useState(false)

  const bg = hovered ? '#B18B50' : '#171512'
  const fg = hovered ? '#171512' : '#E8D5B2'

  return (
    <Link
      to={to}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      style={{
        backgroundColor: bg,
        borderColor: bg,
        color: fg,
      }}
      className={`inline-flex items-center justify-center gap-2.5 border transition-all duration-200 ${className}`}
    >
      {iconLeft && <span style={{ color: fg }}>{iconLeft}</span>}
      <span style={{ color: fg }}>{children}</span>
      {iconRight && <span style={{ color: fg }}>{iconRight}</span>}
    </Link>
  )
}

function WishlistCardAddButton({
  isOutOfStock,
  isAdded,
  onClick,
  productName,
}) {
  const [hovered, setHovered] = useState(false)

  const bg = isOutOfStock
    ? '#ECE7DC'
    : isAdded
      ? '#255237'
      : hovered
        ? '#171512'
        : '#F8F6F1'

  const fg = isOutOfStock
    ? '#8A8174'
    : isAdded
      ? '#FCFBF8'
      : hovered
        ? '#E8D5B2'
        : '#171512'

  const border = isOutOfStock
    ? '#DDD5C7'
    : isAdded
      ? '#255237'
      : hovered
        ? '#171512'
        : '#C5A46D'

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isOutOfStock}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      aria-label={
        isOutOfStock
          ? `${productName} is out of stock`
          : `Add ${productName} to shopping bag`
      }
      style={{
        backgroundColor: bg,
        borderColor: border,
        color: fg,
      }}
      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xs border px-3 py-2 text-[9.5px] font-semibold uppercase tracking-[0.15em] transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed sm:min-h-[38px] sm:w-auto sm:px-3.5"
    >
      {isAdded ? (
        <>
          <Check size={13} strokeWidth={2.2} style={{ color: fg }} />
          <span style={{ color: fg }}>Added</span>
        </>
      ) : (
        <>
          <ShoppingBag size={13} strokeWidth={1.75} style={{ color: fg }} />
          <span style={{ color: fg }}>
            {isOutOfStock ? 'Sold Out' : 'Add to Bag'}
          </span>
        </>
      )}
    </button>
  )
}

const Wishlist = () => {
  const prefersReducedMotion = useReducedMotion()
  const items = useWishlistStore((state) => state.items)
  const removeFromWishlist = useWishlistStore(
    (state) => state.removeFromWishlist
  )
  const clearWishlist = useWishlistStore((state) => state.clearWishlist)

  const addToCart = useCartStore((state) => state.addToCart)
  const [addedId, setAddedId] = useState(null)

  const availableItems = useMemo(
    () => items.filter((item) => item.inStock !== false),
    [items]
  )

  const handleRemove = (product) => {
    removeFromWishlist(product.id)
    toast.success('Removed from your wishlist')
  }

  const handleAddToCart = (product) => {
    if (product.inStock === false) return
    const bottleSize = product.size || '100ml'
    addToCart(
      {
        ...product,
        size: bottleSize,
        selectedSize: product.selectedSize || bottleSize,
      },
      1
    )
    setAddedId(product.id)
    toast.success(`${product.name} (${bottleSize}) added to your bag`)

    window.setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev))
    }, 1500)
  }

  const handleAddAllAvailable = () => {
    if (availableItems.length === 0) return
    availableItems.forEach((product) => {
      const bottleSize = product.size || '100ml'
      addToCart(
        {
          ...product,
          size: bottleSize,
          selectedSize: product.selectedSize || bottleSize,
        },
        1
      )
    })
    toast.success(
      `${availableItems.length} ${
        availableItems.length === 1 ? 'fragrance' : 'fragrances'
      } added to your bag`
    )
  }

  const handleClearWishlist = () => {
    clearWishlist()
    toast.success('Your wishlist has been cleared')
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F8F6F1] pb-24 text-[#171512]">
      {/* Page Header */}
      <section className="relative overflow-hidden bg-[#11100E] px-4 py-11 text-center text-white sm:px-6 md:py-20">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]">
          <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full border border-[#C5A46D] sm:h-72 sm:w-72" />
          <div className="absolute -bottom-28 -right-20 h-80 w-80 rounded-full border border-[#C5A46D] sm:h-96 sm:w-96" />
        </div>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto max-w-2xl"
        >
          <div className="mb-4 flex justify-center sm:mb-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#C5A46D]/45 bg-[#191714] text-[#C5A46D] sm:h-12 sm:w-12">
              <Heart size={19} strokeWidth={1.5} />
            </span>
          </div>

          <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.32em] text-[#C5A46D] sm:mb-3 sm:text-[10px] sm:tracking-[0.38em]">
            Your Personal Edit
          </p>

          <h1 className="font-serif text-[34px] font-light tracking-wide text-white sm:text-5xl md:text-6xl">
            Your Wishlist
          </h1>

          <p className="mx-auto mt-3 max-w-md text-[12.5px] leading-[1.8] text-white/65 sm:mt-4 sm:text-sm sm:leading-7">
            The fragrances that caught your eye, gathered in one quiet space
            until you're ready to wear them.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-[11px] text-white/75 tabular-nums sm:mt-6">
            <Heart size={12} className="text-[#C5A46D]" fill="currentColor" />
            <span>
              {items.length}{' '}
              {items.length === 1 ? 'fragrance' : 'fragrances'} saved
            </span>
          </div>
        </motion.div>
      </section>

      {/* Wishlist Content */}
      <section className="mx-auto max-w-[1440px] px-3.5 py-7 sm:px-8 sm:py-12 md:px-12 md:py-16">
        {items.length > 0 ? (
          <>
            {/* Section Action Bar */}
            <div className="mb-6 flex flex-col gap-3 border-b border-[#E2DACB] pb-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:pb-6">
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <span className="h-px w-5 bg-[#B18B50]" />
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.26em] text-[#A18454]">
                    Saved Fragrances
                  </p>
                </div>
                <h2 className="font-serif text-xl font-normal text-[#171512] sm:text-2xl">
                  Your favourite scents
                </h2>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                {availableItems.length > 1 && (
                  <button
                    type="button"
                    onClick={handleAddAllAvailable}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xs border border-[#D8CBB4] bg-[#FCFBF8] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#171512] transition-colors hover:border-[#B18B50] hover:bg-[#F4EFE6]"
                  >
                    <ShoppingBag size={12.5} className="text-[#9A7A48]" />
                    <span>Move All ({availableItems.length})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClearWishlist}
                  className="inline-flex min-h-[38px] items-center gap-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#82796D] transition-colors hover:text-[#9C4A3B]"
                >
                  <Trash2 size={13.5} />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {items.map((product, index) => {
                  const isOutOfStock = product.inStock === false
                  const isAdded = addedId === product.id
                  const productUrl = product.slug
                    ? `/product/${product.id}/${product.slug}`
                    : `/product/${product.id}`
                  const bottleSize = product.size || '100ml'

                  return (
                    <motion.article
                      key={product.id}
                      layout={!prefersReducedMotion}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 14 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion
                          ? undefined
                          : { opacity: 0, scale: 0.95 }
                      }
                      transition={{
                        duration: 0.25,
                        delay: index < 8 ? index * 0.03 : 0,
                      }}
                      className="group flex min-w-0 flex-col justify-between rounded-xs border border-[#EAE3D7] bg-[#FCFBF8] p-2.5 shadow-[0_8px_24px_rgba(23,21,18,0.03)] transition-colors hover:border-[#C5A46D] sm:p-3.5"
                    >
                      <div>
                        {/* Image Stage */}
                        <div className="relative aspect-[4/5] overflow-hidden bg-[#EFECE6]">
                          <Link
                            to={productUrl}
                            className="block h-full w-full"
                          >
                            <img
                              src={product.image || product.images?.[0]}
                              alt={product.name}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                              }}
                            />
                          </Link>

                          {product.bestseller && (
                            <span className="pointer-events-none absolute left-2 top-2 rounded-xs bg-[#11100E]/90 px-2 py-1 text-[8px] font-medium uppercase tracking-[0.18em] text-[#D9BD8B] sm:left-3 sm:top-3 sm:px-2.5 sm:text-[8.5px]">
                              Bestseller
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemove(product)}
                            aria-label={`Remove ${product.name} from wishlist`}
                            className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DED2] bg-[#FCFBF8]/95 text-[#11100E] shadow-xs transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <Heart size={15} fill="currentColor" />
                          </button>

                          {isOutOfStock && (
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#11100E]/45 px-2">
                              <span className="rounded-xs bg-[#FCFBF8] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#11100E]">
                                Out of stock
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Metadata */}
                        <div className="pt-3 sm:pt-3.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate text-[8.5px] font-semibold uppercase tracking-[0.18em] text-[#A18A64] sm:text-[9px]">
                              {product.brand || "Fay'sParfique"}
                            </span>

                            <span className="shrink-0 text-[9.5px] font-medium uppercase text-[#8E867B] sm:text-[10px]">
                              {bottleSize}
                            </span>
                          </div>

                          <Link to={productUrl} className="mt-1 block">
                            <h3 className="line-clamp-1 font-serif text-[15.5px] font-normal leading-snug text-[#171512] transition-colors hover:text-[#A18A64] sm:text-lg">
                              {product.name}
                            </h3>
                          </Link>

                          <p className="mt-0.5 truncate text-[11px] text-[#82796D] sm:text-xs">
                            {product.scentFamily ||
                              product.category ||
                              'Fine Fragrance'}
                          </p>
                        </div>
                      </div>

                      {/* Price & Add to Bag Footer */}
                      <div className="mt-3.5 flex flex-col gap-2 border-t border-[#EFE9DF] pt-3 sm:mt-4 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-[13.5px] font-semibold text-[#171512] tabular-nums sm:text-sm">
                          {formatPrice(product.price)}
                        </span>

                        <WishlistCardAddButton
                          isOutOfStock={isOutOfStock}
                          isAdded={isAdded}
                          onClick={() => handleAddToCart(product)}
                          productName={product.name}
                        />
                      </div>
                    </motion.article>
                  )
                })}
              </AnimatePresence>
            </div>

            {/* Bottom Navigation */}
            <div className="mt-10 flex flex-col-reverse items-stretch justify-between gap-3.5 border-t border-[#E2DACB] pt-6 sm:mt-16 sm:flex-row sm:items-center sm:pt-8">
              <Link
                to="/shop"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#5D574E] transition-colors hover:text-[#B18B50]"
              >
                <ArrowLeft size={14} />
                <span>Continue shopping</span>
              </Link>

              <DarkActionLink
                to="/cart"
                iconRight={<ArrowRight size={15} />}
                className="min-h-[48px] w-full px-7 py-3.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] sm:w-auto"
              >
                View shopping bag
              </DarkActionLink>
            </div>
          </>
        ) : (
          /* Empty Wishlist State */
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mx-auto flex max-w-xl flex-col items-center rounded-xs border border-[#E6DED2] bg-[#FCFBF8] px-5 py-11 text-center shadow-[0_18px_45px_rgba(23,21,18,0.04)] sm:py-14 md:px-8"
          >
            <div className="mb-5 flex h-18 w-18 items-center justify-center rounded-full border border-[#DFD0B1] bg-[#F5F0E6] sm:mb-6 sm:h-24 sm:w-24">
              <Heart size={28} strokeWidth={1.25} className="text-[#B18B50]" />
            </div>

            <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.3em] text-[#A18A64]">
              A Little Room For Desire
            </p>

            <h2 className="font-serif text-2xl font-normal text-[#171512] sm:text-3xl md:text-4xl">
              Nothing saved just yet.
            </h2>

            <p className="mt-3 max-w-sm text-[13px] leading-[1.85] text-[#82796D]">
              Discover fragrances that speak to your mood and style. Save your
              favourites here and return whenever you're ready.
            </p>

            <DarkActionLink
              to="/shop"
              iconLeft={<Sparkles size={14} />}
              iconRight={<ArrowRight size={15} />}
              className="mt-7 min-h-[48px] w-full max-w-[280px] px-7 py-3.5 text-[10px] font-semibold uppercase tracking-[0.2em]"
            >
              Explore fragrances
            </DarkActionLink>
          </motion.div>
        )}
      </section>
    </main>
  )
}

export default Wishlist
