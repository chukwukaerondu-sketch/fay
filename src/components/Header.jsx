import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Heart,
  ShoppingBag,
  Menu,
  X,
  ChevronRight,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react'

import fayLogo from '../assets/faylogo.webp'
import useCartStore from '../store/cartstore'
import useWishlistStore from '../store/wishliststore'

const navigation = [
  { name: 'Home', path: '/' },
  { name: 'Shop All', path: '/shop' },
  { name: 'About Us', path: '/about' },
  { name: 'Contact', path: '/contact' },
]

const popularSearches = [
  'Oud',
  'Vanilla',
  'Bergamot',
  'Amber',
  'Rose',
]

const formatBadgeCount = (count) =>
  count > 99 ? '99+' : count

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [isScrolled, setIsScrolled] = useState(false)

  // Zustand stores
  const cartCount = useCartStore((state) =>
    state.items.reduce((total, item) => total + item.quantity, 0)
  )

  const wishlistCount = useWishlistStore((state) =>
    state.items?.length ?? state.wishlist?.length ?? 0
  )

  const navigate = useNavigate()
  const location = useLocation()
  const searchInputRef = useRef(null)
  const mobileSearchRef = useRef(null)

  // Track page scroll
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 16)
    }

    handleScroll()

    window.addEventListener('scroll', handleScroll, {
      passive: true,
    })

    return () =>
      window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close menus on route changes
  useEffect(() => {
    setMobileOpen(false)
    setSearchOpen(false)
  }, [location.pathname, location.search])

  // Focus desktop search when opened
  useEffect(() => {
    if (searchOpen) {
      const timer = requestAnimationFrame(() => {
        searchInputRef.current?.focus()
      })

      return () => cancelAnimationFrame(timer)
    }
  }, [searchOpen])

  // Lock body scroll while mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false)
        setSearchOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileOpen])

  const executeSearch = (rawQuery) => {
    const query = rawQuery.trim()

    if (!query) return

    navigate(`/shop?search=${encodeURIComponent(query)}`)

    setSearchOpen(false)
    setMobileOpen(false)
    setSearchQuery('')
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    executeSearch(searchQuery)
  }

  return (
    <>
      <header className="sticky top-0 z-50 w-full">

        {/* Announcement Bar */}
        <div className="bg-[#11100E] px-4 py-2 text-center text-[#E8D5B2]">
          <p className="flex items-center justify-center gap-2 text-[10px] font-medium uppercase tracking-[0.18em]">
            <span>Discover your signature scent</span>

            <span className="text-[#C5A46D]" aria-hidden="true">
              ✦
            </span>

            <span className="hidden xs:inline">
              Luxury in every drop
            </span>
          </p>
        </div>

        {/* Main Header */}
        <div
          className={`border-b border-[#E9E3D8] transition-all duration-300 ${
            isScrolled
              ? 'bg-[#F8F6F1]/95 shadow-[0_4px_20px_-10px_rgba(23,21,18,0.12)] backdrop-blur-md'
              : 'bg-[#F8F6F1]'
          }`}
        >
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
            <div className="grid h-[74px] grid-cols-3 items-center gap-4 sm:h-[84px] lg:flex lg:h-[98px] lg:justify-between">

              {/* Mobile Menu Button */}
              <div className="flex items-center lg:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false)
                    setMobileOpen(true)
                  }}
                  className="rounded-full p-2.5 -ml-2.5 text-[#171512] transition-all hover:text-[#B18B50] active:scale-95"
                  aria-label="Open navigation menu"
                  aria-expanded={mobileOpen}
                  aria-controls="mobile-navigation"
                >
                  <Menu size={22} strokeWidth={1.6} />
                </button>
              </div>

              {/* Brand Logo */}
              <Link
                to="/"
                className="group flex shrink-0 items-center justify-self-center gap-3 sm:gap-3.5 lg:justify-self-auto"
                aria-label="Fay'sParfique home"
              >
                <div className="relative h-[44px] w-[44px] shrink-0 overflow-hidden rounded-full border border-[#C5A46D]/60 bg-[#11100E] p-1 shadow-[0_4px_14px_rgba(17,16,14,0.16)] transition-all duration-300 group-hover:border-[#D4AF6A] sm:h-[52px] sm:w-[52px] lg:h-[60px] lg:w-[60px]">
                  <img
                    src={fayLogo}
                    alt="Fay's Parfique emblem"
                    className="h-full w-full rounded-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="flex flex-col items-start">
                  <span className="whitespace-nowrap font-serif text-[19px] leading-none tracking-[0.07em] text-[#171512] sm:text-[24px] lg:text-[28px]">
                    Fay's<span className="text-[#B18B50]">Parfique</span>
                  </span>

                  <span className="mt-1.5 hidden text-[7.5px] uppercase tracking-[0.34em] text-[#8A7C66] transition-colors group-hover:text-[#B18B50] sm:block lg:text-[8.5px]">
                    The Art of Fragrance
                  </span>
                </div>
              </Link>

              {/* Desktop Navigation */}
              <nav
                aria-label="Primary navigation"
                className="hidden items-center gap-10 lg:flex"
              >
                {navigation.map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) =>
                      `relative py-2 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors duration-300 ${
                        isActive
                          ? 'text-[#B18B50]'
                          : 'text-[#4C4841] hover:text-[#B18B50]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {item.name}

                        {isActive && (
                          <motion.span
                            layoutId="activeNav"
                            transition={{
                              type: 'spring',
                              stiffness: 380,
                              damping: 32,
                            }}
                            className="absolute bottom-0 left-0 h-[1.5px] w-full bg-[#B18B50]"
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </nav>

              {/* Header Actions */}
              <div className="flex items-center justify-end gap-1 sm:gap-3">

                {/* Search */}
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen((prev) => !prev)
                    setMobileOpen(false)
                  }}
                  className={`rounded-full p-2.5 transition-all active:scale-95 ${
                    searchOpen
                      ? 'bg-[#EFECE4] text-[#B18B50]'
                      : 'text-[#29251F] hover:text-[#B18B50]'
                  }`}
                  aria-label={
                    searchOpen ? 'Close search' : 'Search products'
                  }
                  aria-expanded={searchOpen}
                >
                  {searchOpen ? (
                    <X size={20} strokeWidth={1.6} />
                  ) : (
                    <Search size={20} strokeWidth={1.6} />
                  )}
                </button>

                {/* Wishlist */}
                <Link
                  to="/wishlist"
                  className="relative hidden p-2.5 text-[#29251F] transition-all hover:text-[#B18B50] active:scale-95 sm:flex"
                  aria-label={`Wishlist (${wishlistCount} items)`}
                >
                  <Heart size={20} strokeWidth={1.6} />

                  {wishlistCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[#171512] px-1 text-[9px] font-medium text-[#E8D5B2]">
                      {formatBadgeCount(wishlistCount)}
                    </span>
                  )}
                </Link>

                {/* Shopping Bag */}
                <Link
                  to="/cart"
                  className="relative -mr-2 p-2.5 text-[#29251F] transition-all hover:text-[#B18B50] active:scale-95 sm:mr-0"
                  aria-label={`Shopping bag (${cartCount} items)`}
                >
                  <ShoppingBag size={20} strokeWidth={1.6} />

                  {cartCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#B18B50] px-1 text-[9px] font-medium text-white shadow-sm">
                      {formatBadgeCount(cartCount)}
                    </span>
                  )}
                </Link>
              </div>
            </div>

            {/* Expandable Search Panel */}
            <AnimatePresence>
              {searchOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{
                    duration: 0.24,
                    ease: 'easeOut',
                  }}
                  className="overflow-hidden border-t border-[#E9E3D8]"
                >
                  <div className="space-y-3.5 py-4 sm:py-5">
                    <form
                      onSubmit={handleSearchSubmit}
                      className="flex items-center gap-3 border border-[#E2DACB] bg-white/80 px-3.5 py-2.5 transition-colors focus-within:border-[#B18B50]"
                    >
                      <Search
                        size={18}
                        className="shrink-0 text-[#B18B50]"
                      />

                      <input
                        ref={searchInputRef}
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search notes, collections, or scents..."
                        className="min-w-0 flex-1 bg-transparent text-[16px] text-[#171512] outline-none placeholder:text-[#9E9485] sm:text-sm"
                      />

                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('')
                            searchInputRef.current?.focus()
                          }}
                          className="p-1 text-[#9E9485] hover:text-[#171512]"
                          aria-label="Clear search query"
                        >
                          <X size={15} />
                        </button>
                      )}

                      <button
                        type="submit"
                        className="shrink-0 bg-[#171512] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#E8D5B2] transition-colors hover:bg-[#B18B50] hover:text-white"
                      >
                        Search
                      </button>
                    </form>

                    {/* Popular Searches */}
                    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                      <span className="flex shrink-0 items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-[#8A7C66]">
                        <Sparkles
                          size={11}
                          className="text-[#B18B50]"
                        />
                        Popular:
                      </span>

                      {popularSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => executeSearch(term)}
                          className="shrink-0 bg-[#EFECE4]/80 px-2.5 py-1 text-[11px] text-[#4C4841] transition-colors hover:bg-[#B18B50] hover:text-white"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-[60] bg-[#11100E]/50 backdrop-blur-[2px] lg:hidden"
              aria-hidden="true"
            />

            {/* Drawer */}
            <motion.aside
              id="mobile-navigation"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{
                type: 'spring',
                damping: 30,
                stiffness: 320,
              }}
              className="fixed inset-y-0 left-0 z-[70] flex w-[86%] max-w-[360px] flex-col justify-between overflow-y-auto bg-[#F8F6F1] shadow-2xl lg:hidden"
            >
              <div>
                {/* Drawer Header */}
                <div className="flex items-center justify-between border-b border-[#E9E3D8] px-6 py-5">
                  <div className="flex items-center gap-3">
                    <div className="h-[46px] w-[46px] shrink-0 overflow-hidden rounded-full border border-[#C5A46D]/60 bg-[#11100E] p-1">
                      <img
                        src={fayLogo}
                        alt="Fay's Parfique emblem"
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>

                    <div>
                      <p className="font-serif text-[20px] leading-none tracking-[0.06em] text-[#171512]">
                        Fay's<span className="text-[#B18B50]">Parfique</span>
                      </p>

                      <p className="mt-1.5 text-[8px] uppercase tracking-[0.3em] text-[#8A7C66]">
                        The Art of Fragrance
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="-mr-2 p-2 text-[#29251F] transition-all hover:text-[#B18B50] active:scale-95"
                    aria-label="Close navigation menu"
                  >
                    <X size={22} strokeWidth={1.6} />
                  </button>
                </div>

                {/* Drawer Search */}
                <div className="px-6 pt-5">
                  <form
                    onSubmit={handleSearchSubmit}
                    className="flex items-center gap-2.5 border border-[#E5DEC9] bg-white px-3.5 py-2.5 focus-within:border-[#B18B50]"
                  >
                    <Search
                      size={16}
                      className="shrink-0 text-[#B18B50]"
                    />

                    <input
                      ref={mobileSearchRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Find a fragrance..."
                      className="min-w-0 flex-1 bg-transparent text-[16px] text-[#171512] outline-none placeholder:text-[#9E9485]"
                    />

                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="text-[#9E9485] hover:text-[#171512]"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </form>
                </div>

                {/* Navigation Links */}
                <nav className="mt-4 flex flex-col px-6">
                  {navigation.map((item, index) => (
                    <motion.div
                      key={item.name}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.05 + index * 0.05,
                      }}
                    >
                      <NavLink
                        to={item.path}
                        end={item.path === '/'}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex min-h-[54px] items-center justify-between border-b border-[#E9E3D8] text-[12px] font-medium uppercase tracking-[0.18em] transition-colors ${
                            isActive
                              ? 'text-[#B18B50]'
                              : 'text-[#29251F] active:text-[#B18B50]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span className="flex items-center gap-2.5">
                              {isActive && (
                                <span className="h-1.5 w-1.5 rounded-full bg-[#B18B50]" />
                              )}

                              {item.name}
                            </span>

                            <ChevronRight
                              size={16}
                              className={
                                isActive
                                  ? 'text-[#B18B50]'
                                  : 'text-[#9E9485]'
                              }
                            />
                          </>
                        )}
                      </NavLink>
                    </motion.div>
                  ))}
                </nav>
              </div>

              {/* Bottom Utility Section */}
              <div className="mt-8 space-y-5 border-t border-[#E9E3D8] bg-[#F2EFE8] px-6 py-6">
                <div className="grid grid-cols-2 gap-3">

                  {/* Wishlist */}
                  <Link
                    to="/wishlist"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[46px] items-center justify-center gap-2 border border-[#E5DEC9] bg-[#F8F6F1] px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[#29251F] transition-colors active:border-[#B18B50]"
                  >
                    <Heart
                      size={16}
                      className="text-[#B18B50]"
                    />

                    <span>Wishlist</span>

                    {wishlistCount > 0 && (
                      <span className="text-[#8A7C66]">
                        ({formatBadgeCount(wishlistCount)})
                      </span>
                    )}
                  </Link>

                  {/* Cart */}
                  <Link
                    to="/cart"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[46px] items-center justify-center gap-2 bg-[#171512] px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[#E8D5B2] transition-colors active:bg-[#B18B50] active:text-white"
                  >
                    <ShoppingBag size={16} />

                    <span>
                      Bag ({formatBadgeCount(cartCount)})
                    </span>
                  </Link>
                </div>

                {/* Brand Tagline */}
                <div className="flex items-center justify-between pt-2 text-[#7A7061]">
                  <span className="text-[9px] uppercase tracking-[0.2em]">
                    Elegance has a fragrance.
                  </span>

                  <a
                    href="https://instagram.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#29251F] transition-colors hover:text-[#B18B50]"
                  >
                    Instagram
                    <ArrowUpRight size={14} />
                  </a>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
