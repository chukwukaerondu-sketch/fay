import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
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

const Wishlist = () => {
  const items = useWishlistStore((state) => state.items)
  const removeFromWishlist = useWishlistStore(
    (state) => state.removeFromWishlist
  )
  const clearWishlist = useWishlistStore(
    (state) => state.clearWishlist
  )

  const addToCart = useCartStore((state) => state.addToCart)
  const [addedId, setAddedId] = useState(null)

  const handleRemove = (product) => {
    removeFromWishlist(product.id)
    toast.success('Removed from your wishlist')
  }

  const handleAddToCart = (product) => {
    if (product.inStock === false) return
    addToCart(product, 1)
    setAddedId(product.id)
    toast.success(`${product.name} added to your bag`)

    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev))
    }, 1500)
  }

  const handleClearWishlist = () => {
    clearWishlist()
    toast.success('Your wishlist has been cleared')
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F8F6F1] pb-20 text-[#171512]">
      {/* Page Header */}
      <section className="relative overflow-hidden bg-[#11100E] px-4 py-12 text-center text-white sm:px-6 md:py-22">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]">
          <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full border border-[#C5A46D] sm:h-72 sm:w-72" />
          <div className="absolute -bottom-28 -right-20 h-80 w-80 rounded-full border border-[#C5A46D] sm:h-96 sm:w-96" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto max-w-2xl"
        >
          <div className="mb-4 flex justify-center sm:mb-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#C5A46D]/45 bg-[#191714] text-[#C5A46D] sm:h-12 sm:w-12">
              <Heart size={19} strokeWidth={1.5} />
            </span>
          </div>

          <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.34em] text-[#C5A46D] sm:mb-3 sm:text-[10px] sm:tracking-[0.4em]">
            Your Personal Edit
          </p>

          <h1 className="font-serif text-[34px] font-light tracking-wide text-white sm:text-5xl md:text-6xl">
            Your Wishlist
          </h1>

          <p className="mx-auto mt-3.5 max-w-md text-[12.5px] leading-[1.8] text-white/60 sm:mt-5 sm:text-sm sm:leading-7">
            The fragrances that caught your eye, gathered in one quiet space
            until you're ready to wear them.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11px] text-white/65 tabular-nums sm:mt-7">
            <Heart size={12} className="text-[#C5A46D]" fill="currentColor" />
            <span>
              {items.length} {items.length === 1 ? 'fragrance' : 'fragrances'} saved
            </span>
          </div>
        </motion.div>
      </section>

      {/* Wishlist Content */}
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 sm:py-12 md:px-12 md:py-16">
        {items.length > 0 ? (
          <>
            {/* Section Action Bar */}
            <div className="mb-6 flex items-center justify-between gap-4 border-b border-[#E2DACB] pb-4 sm:mb-8 sm:pb-6">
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

              <button
                type="button"
                onClick={handleClearWishlist}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#82796D] transition-colors hover:text-[#9C4A3B]"
              >
                <Trash2 size={13.5} />
                <span>Clear</span>
              </button>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {items.map((product, index) => {
                  const isOutOfStock = product.inStock === false
                  const isAdded = addedId === product.id

                  return (
                    <motion.article
                      key={product.id}
                      layout
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{
                        duration: 0.28,
                        delay: index < 8 ? index * 0.03 : 0,
                      }}
                      className="group flex min-w-0 flex-col justify-between border border-[#EAE3D7] bg-[#FCFBF8] p-2.5 shadow-[0_8px_24px_rgba(23,21,18,0.03)] sm:p-3.5"
                    >
                      <div>
                        {/* Image Stage */}
                        <div className="relative aspect-[4/5] overflow-hidden bg-[#EFECE6]">
                          <Link
                            to={`/product/${product.id}`}
                            className="block h-full w-full"
                          >
                            <img
                              src={product.image || product.images?.[0]}
                              alt={product.name}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                              }}
                            />
                          </Link>

                          {product.bestseller && (
                            <span className="pointer-events-none absolute left-2 top-2 bg-[#11100E]/90 px-2.5 py-1 text-[8px] font-medium uppercase tracking-[0.18em] text-[#D9BD8B] sm:left-3 sm:top-3 sm:px-3 sm:py-1.5 sm:text-[9px]">
                              Bestseller
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemove(product)}
                            aria-label={`Remove ${product.name} from wishlist`}
                            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border border-[#E6DED2] bg-[#FCFBF8]/95 text-[#11100E] shadow-xs transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 sm:right-3 sm:top-3 sm:h-9 sm:w-9"
                          >
                            <Heart size={15} fill="currentColor" />
                          </button>

                          {isOutOfStock && (
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#11100E]/45 px-2">
                              <span className="bg-[#FCFBF8] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#11100E]">
                                Out of stock
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Metadata */}
                        <div className="pt-3 sm:pt-3.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate text-[8.5px] font-semibold uppercase tracking-[0.18em] text-[#A18A64] sm:text-[9px] sm:tracking-[0.2em]">
                              {product.brand || "Fay'sParfique"}
                            </span>

                            <span className="shrink-0 text-[9.5px] text-[#8E867B] sm:text-[10px]">
                              {product.size || '50ml'}
                            </span>
                          </div>

                          <Link to={`/product/${product.id}`}>
                            <h3 className="mt-1 truncate font-serif text-[15.5px] font-normal leading-snug text-[#171512] transition-colors hover:text-[#A18A64] sm:text-lg">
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
                        <span className="text-[13px] font-semibold text-[#171512] tabular-nums sm:text-sm">
                          {formatPrice(product.price)}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleAddToCart(product)}
                          disabled={isOutOfStock}
                          className={`inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 border px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] transition-all sm:w-auto sm:px-3 ${
                            isAdded
                              ? 'border-[#5E825A] bg-[#5E825A] text-white'
                              : 'border-[#C5A46D] bg-[#F8F6F1] text-[#171512] hover:border-[#171512] hover:bg-[#171512] hover:text-[#E8D5B2]'
                          } disabled:cursor-not-allowed disabled:opacity-40`}
                        >
                          {isAdded ? (
                            <>
                              <Check size={12} strokeWidth={2.2} />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag size={12.5} strokeWidth={1.7} />
                              <span>Add</span>
                            </>
                          )}
                        </button>
                      </div>
                    </motion.article>
                  )
                })}
              </AnimatePresence>
            </div>

            {/* Bottom Navigation */}
            <div className="mt-12 flex flex-col-reverse items-stretch justify-between gap-3.5 border-t border-[#E2DACB] pt-6 sm:mt-16 sm:flex-row sm:items-center sm:pt-8">
              <Link
                to="/shop"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#5D574E] transition-colors hover:text-[#B18B50]"
              >
                <ArrowLeft size={14} />
                <span>Continue shopping</span>
              </Link>

              <Link
                to="/cart"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 bg-[#171512] px-7 py-3.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2] transition-all hover:bg-[#B18B50] hover:text-[#171512] sm:w-auto"
              >
                <span>View shopping bag</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </>
        ) : (
          /* Empty Wishlist State */
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mx-auto flex max-w-xl flex-col items-center border border-[#E6DED2] bg-[#FCFBF8] px-5 py-12 text-center shadow-[0_18px_45px_rgba(23,21,18,0.04)] md:px-8 md:py-18"
          >
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-[#DFD0B1] bg-[#F5F0E6] sm:h-24 sm:w-24">
              <Heart size={30} strokeWidth={1.2} className="text-[#B18B50]" />
            </div>

            <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.32em] text-[#A18A64]">
              A Little Room For Desire
            </p>

            <h2 className="font-serif text-2xl font-normal text-[#171512] sm:text-3xl md:text-4xl">
              Nothing saved just yet.
            </h2>

            <p className="mt-3 max-w-sm text-[13px] leading-[1.85] text-[#82796D]">
              Discover fragrances that speak to your mood and style. Save your
              favourites here and return whenever you're ready.
            </p>

            <Link
              to="/shop"
              className="mt-8 inline-flex min-h-[48px] w-full max-w-[270px] items-center justify-center gap-2.5 bg-[#171512] px-7 py-3.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E8D5B2] transition-all hover:bg-[#B18B50] hover:text-[#171512]"
            >
              <Sparkles size={14} />
              <span>Explore fragrances</span>
              <ArrowRight size={15} />
            </Link>
          </motion.div>
        )}
      </section>
    </main>
  )
}

export default Wishlist