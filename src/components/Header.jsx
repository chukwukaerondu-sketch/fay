import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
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

const popularSearches = ['Oud', 'Vanilla', 'Bergamot', 'Amber', 'Rose']

const INSTAGRAM_URL =
  'https://www.instagram.com/fays_parfique?hvrq=ZHJ1czdvM2l2ZjNj&utm_source=qr'

const formatBadgeCount = (count) => (count > 99 ? '99+' : count)

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [isScrolled, setIsScrolled] = useState(false)
  const [isSearchBtnHovered, setIsSearchBtnHovered] = useState(false)
  const [isDrawerBagHovered, setIsDrawerBagHovered] = useState(false)

  const prefersReducedMotion = useReducedMotion()

  // Zustand stores
  const cartCount = useCartStore((state) =>
    state.items.reduce((total, item) => total + item.quantity, 0)
  )

  const wishlistCount = useWishlistStore(
    (state) => state.items?.length ?? state.wishlist?.length ?? 0
  )

  const navigate = useNavigate()
  const location = useLocation()
  const searchInputRef = useRef(null)
  const mobileSearchRef = useRef(null)
  const menuButtonRef = useRef(null)
  const wasMobileOpenRef = useRef(false)

  // Track page scroll
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 16)
    }

    handleScroll()

    window.addEventListener('scroll', handleScroll, {
      passive: true,
    })

    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close menus on route changes
  useEffect(() => {
    setMobileOpen(false)
    setSearchOpen(false)
  }, [location.pathname, location.search])

  // Focus desktop search when opened
  useEffect(() => {
    if (!searchOpen) return

    const timer = requestAnimationFrame(() => {
      searchInputRef.current?.focus()
    })

    return () => cancelAnimationFrame(timer)
  }, [searchOpen])

  // Keyboard shortcut (Cmd/Ctrl + K) to toggle search & Escape to close
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setMobileOpen(false)
        setSearchOpen((prev) => !prev)
        return
      }

      if (e.key === 'Escape') {
        setSearchOpen(false)
        setMobileOpen(false)
      }
    }

    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [])

  // Lock body scroll while mobile drawer is open & restore menu button focus on close
  useEffect(() => {
    if (mobileOpen) {
      wasMobileOpenRef.current = true
      const previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'

      const timer = requestAnimationFrame(() => {
        mobileSearchRef.current?.focus()
      })

      return () => {
        document.body.style.overflow = previousOverflow
        cancelAnimationFrame(timer)
      }
    }

    if (wasMobileOpenRef.current) {
      wasMobileOpenRef.current = false
      menuButtonRef.current?.focus()
    }
  }, [mobileOpen])

  const executeSearch = useCallback(
    (rawQuery) => {
      const query = rawQuery.trim()
      if (!query) return

      navigate(`/shop?search=${encodeURIComponent(query)}`)
      setSearchOpen(false)
      setMobileOpen(false)
      setSearchQuery('')
    },
    [navigate]
  )

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    executeSearch(searchQuery)
  }

  return (
    <>
      <header className="sticky top-0 z-50 w-full font-sans antialiased">
        {/* Announcement Bar */}
        <div className="bg-[#11100E] px-4 py-2 text-center text-[#E8D5B2]">
          <p className="flex items-center justify-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em]">
            <span>Affordable scents · Swift delivery</span>

            <span className="text-[#C5A46D]" aria-hidden="true">
              ✦
            </span>

            <span className="hidden xs:inline">
              Smell amazing without breaking the bank
            </span>
          </p>
        </div>

        {/* Main Header */}
        <div
          className={`border-b border-[#E9E3D8] transition-all duration-300 ${
            isScrolled
              ? 'bg-[#F8F6F1]/95 shadow-[0_6px_24px_-12px_rgba(23,21,18,0.14)] backdrop-blur-md'
              : 'bg-[#F8F6F1]'
          }`}
        >
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
            <div className="grid h-[74px] grid-cols-3 items-center gap-4 sm:h-[84px] lg:flex lg:h-[96px] lg:justify-between">
              {/* Mobile Menu Button */}
              <div className="flex items-center lg:hidden">
                <button
                  ref={menuButtonRef}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false)
                    setMobileOpen(true)
                  }}
                  className="-ml-2 rounded-full p-2.5 text-[#171512] transition-colors hover:bg-[#EFECE4] hover:text-[#9A7A48] active:scale-95"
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
                <div className="relative h-[44px] w-[44px] shrink-0 overflow-hidden rounded-full border border-[#C5A46D]/65 bg-[#11100E] p-1 shadow-[0_4px_14px_rgba(17,16,14,0.16)] transition-all duration-300 group-hover:border-[#D4AF6A] sm:h-[52px] sm:w-[52px] lg:h-[58px] lg:w-[58px]">
                  <img
                    src={fayLogo}
                    alt="Fay's Parfique emblem"
                    className="h-full w-full rounded-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="flex flex-col items-start">
                  <span className="whitespace-nowrap font-serif text-[19px] font-normal leading-none tracking-[0.06em] text-[#171512] sm:text-[24px] lg:text-[27px]">
                    Fay's<span className="text-[#B18B50]">Parfique</span>
                  </span>

                  <span className="mt-1.5 hidden text-[7.5px] font-medium uppercase tracking-[0.32em] text-[#7D715E] transition-colors group-hover:text-[#9A7A48] sm:block lg:text-[8.5px]">
                    The Art of Fragrance
                  </span>
                </div>
              </Link>

              {/* Desktop Navigation */}
              <nav
                aria-label="Primary navigation"
                className="hidden items-center gap-9 xl:gap-10 lg:flex"
              >
                {navigation.map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) =>
                      `relative py-2 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors duration-200 ${
                        isActive
                          ? 'text-[#9A7A48]'
                          : 'text-[#4C4841] hover:text-[#171512]'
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
              <div className="flex items-center justify-end gap-1 sm:gap-2.5">
                {/* Search */}
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen((prev) => !prev)
                    setMobileOpen(false)
                  }}
                  className={`rounded-full p-2.5 transition-all active:scale-95 ${
                    searchOpen
                      ? 'bg-[#EFE8DC] text-[#9A7A48]'
                      : 'text-[#29251F] hover:bg-[#EFECE4] hover:text-[#9A7A48]'
                  }`}
                  aria-label={searchOpen ? 'Close search' : 'Search products'}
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
                  className="relative hidden rounded-full p-2.5 text-[#29251F] transition-all hover:bg-[#EFECE4] hover:text-[#9A7A48] active:scale-95 sm:flex"
                  aria-label={`Wishlist (${wishlistCount} items)`}
                >
                  <Heart size={20} strokeWidth={1.6} />

                  {wishlistCount > 0 && (
                    <span
                      style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
                      className="absolute right-1 top-1 flex h-[16px] min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-semibold tabular-nums"
                    >
                      {formatBadgeCount(wishlistCount)}
                    </span>
                  )}
                </Link>

                {/* Shopping Bag */}
                <Link
                  to="/cart"
                  className="relative -mr-1.5 rounded-full p-2.5 text-[#29251F] transition-all hover:bg-[#EFECE4] hover:text-[#9A7A48] active:scale-95 sm:mr-0"
                  aria-label={`Shopping bag (${cartCount} items)`}
                >
                  <ShoppingBag size={20} strokeWidth={1.6} />

                  {cartCount > 0 && (
                    <span
                      style={{ backgroundColor: '#B18B50', color: '#171512' }}
                      className="absolute right-1 top-1 flex h-[16px] min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold tabular-nums shadow-xs"
                    >
                      {formatBadgeCount(cartCount)}
                    </span>
                  )}
                </Link>
              </div>
            </div>

            {/* Expandable Search Panel */}
            <AnimatePresence initial={false}>
              {searchOpen && (
                <motion.div
                  initial={
                    prefersReducedMotion ? false : { height: 0, opacity: 0 }
                  }
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={
                    prefersReducedMotion
                      ? undefined
                      : { height: 0, opacity: 0 }
                  }
                  transition={{
                    duration: 0.24,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="overflow-hidden border-t border-[#E9E3D8]"
                >
                  <div className="space-y-3.5 py-4 sm:py-5">
                    <form
                      onSubmit={handleSearchSubmit}
                      className="flex items-center gap-3 border border-[#DDD4C6] bg-white px-3.5 py-2 shadow-[0_6px_18px_rgba(23,21,18,0.03)] transition-colors focus-within:border-[#B18B50]"
                    >
                      <Search
                        size={18}
                        className="shrink-0 text-[#9A7A48]"
                      />

                      <input
                        ref={searchInputRef}
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search notes, collections, or scents..."
                        aria-label="Search fragrances"
                        className="min-w-0 flex-1 bg-transparent text-[16px] text-[#171512] outline-none placeholder:text-[#968D80] sm:text-sm"
                      />

                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('')
                            searchInputRef.current?.focus()
                          }}
                          className="rounded-full p-1 text-[#8A8174] transition-colors hover:bg-[#F4F0E8] hover:text-[#171512]"
                          aria-label="Clear search query"
                        >
                          <X size={15} />
                        </button>
                      )}

                      <button
                        type="submit"
                        onMouseEnter={() => setIsSearchBtnHovered(true)}
                        onMouseLeave={() => setIsSearchBtnHovered(false)}
                        onFocus={() => setIsSearchBtnHovered(true)}
                        onBlur={() => setIsSearchBtnHovered(false)}
                        style={{
                          backgroundColor: isSearchBtnHovered
                            ? '#B18B50'
                            : '#171512',
                          color: isSearchBtnHovered ? '#171512' : '#E8D5B2',
                        }}
                        className="shrink-0 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors"
                      >
                        <span
                          style={{
                            color: isSearchBtnHovered ? '#171512' : '#E8D5B2',
                          }}
                          className="whitespace-nowrap"
                        >
                          Search
                        </span>
                      </button>
                    </form>

                    {/* Popular Searches */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        <span className="flex shrink-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7D715E]">
                          <Sparkles
                            size={11}
                            className="text-[#9A7A48]"
                          />
                          Popular:
                        </span>

                        {popularSearches.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => executeSearch(term)}
                            className="shrink-0 rounded-full border border-[#E5DEC9] bg-[#FCFBF8] px-3 py-1 text-[11px] font-medium text-[#4C4841] transition-colors hover:border-[#B18B50] hover:bg-[#171512] hover:text-[#E8D5B2]"
                          >
                            {term}
                          </button>
                        ))}
                      </div>

                      <span className="hidden shrink-0 text-[10px] text-[#8A8174] md:inline">
                        Press <kbd className="rounded border border-[#DDD4C6] bg-[#FCFBF8] px-1.5 py-0.5 font-sans text-[9.5px] text-[#514A40]">Esc</kbd> to close
                      </span>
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
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-[60] bg-[#11100E]/55 backdrop-blur-[2px] lg:hidden"
              aria-hidden="true"
            />

            {/* Drawer */}
            <motion.aside
              id="mobile-navigation"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={prefersReducedMotion ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '-100%' }}
              transition={{
                type: 'spring',
                damping: 30,
                stiffness: 320,
              }}
              className="fixed inset-y-0 left-0 z-[70] flex w-[86%] max-w-[360px] flex-col justify-between overflow-y-auto bg-[#F8F6F1] shadow-2xl lg:hidden"
            >
              <div>
                {/* Drawer Header */}
                <div className="flex items-center justify-between border-b border-[#E9E3D8] bg-[#FCFBF8] px-6 py-5">
                  <div className="flex items-center gap-3">
                    <div className="h-[46px] w-[46px] shrink-0 overflow-hidden rounded-full border border-[#C5A46D]/65 bg-[#11100E] p-1">
                      <img
                        src={fayLogo}
                        alt="Fay's Parfique emblem"
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>

                    <div>
                      <p className="font-serif text-[20px] font-normal leading-none tracking-[0.06em] text-[#171512]">
                        Fay's<span className="text-[#B18B50]">Parfique</span>
                      </p>

                      <p className="mt-1.5 text-[8px] font-medium uppercase tracking-[0.28em] text-[#7D715E]">
                        The Art of Fragrance
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="-mr-2 rounded-full p-2 text-[#29251F] transition-colors hover:bg-[#EFECE4] hover:text-[#9A7A48] active:scale-95"
                    aria-label="Close navigation menu"
                  >
                    <X size={22} strokeWidth={1.6} />
                  </button>
                </div>

                {/* Drawer Search */}
                <div className="px-6 pt-5">
                  <form
                    onSubmit={handleSearchSubmit}
                    className="flex items-center gap-2 border border-[#DDD4C6] bg-white px-3 py-2 focus-within:border-[#B18B50]"
                  >
                    <Search
                      size={16}
                      className="shrink-0 text-[#9A7A48]"
                    />

                    <input
                      ref={mobileSearchRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Find a fragrance..."
                      aria-label="Find a fragrance"
                      className="min-w-0 flex-1 bg-transparent text-[16px] text-[#171512] outline-none placeholder:text-[#968D80]"
                    />

                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('')
                          mobileSearchRef.current?.focus()
                        }}
                        aria-label="Clear search"
                        className="rounded-full p-1 text-[#8A8174] hover:bg-[#F4F0E8] hover:text-[#171512]"
                      >
                        <X size={14} />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        className="rounded-sm bg-[#F5F0E6] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#514A40] hover:bg-[#171512] hover:text-[#E8D5B2]"
                      >
                        Go
                      </button>
                    )}
                  </form>
                </div>

                {/* Navigation Links */}
                <nav aria-label="Mobile menu links" className="mt-4 flex flex-col px-6">
                  {navigation.map((item, index) => (
                    <motion.div
                      key={item.name}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, x: -12 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.05 + index * 0.04,
                      }}
                    >
                      <NavLink
                        to={item.path}
                        end={item.path === '/'}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex min-h-[54px] items-center justify-between border-b border-[#E9E3D8] text-[12px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                            isActive
                              ? 'text-[#9A7A48]'
                              : 'text-[#29251F] hover:text-[#9A7A48]'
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
                                isActive ? 'text-[#9A7A48]' : 'text-[#8A8174]'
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
                    className="flex min-h-[46px] items-center justify-center gap-2 border border-[#DDD4C6] bg-[#FCFBF8] px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#29251F] transition-colors hover:border-[#B18B50]"
                  >
                    <Heart size={16} className="text-[#9A7A48]" />

                    <span>Wishlist</span>

                    {wishlistCount > 0 && (
                      <span className="text-[#7D715E] tabular-nums">
                        ({formatBadgeCount(wishlistCount)})
                      </span>
                    )}
                  </Link>

                  {/* Cart */}
                  <Link
                    to="/cart"
                    onClick={() => setMobileOpen(false)}
                    onMouseEnter={() => setIsDrawerBagHovered(true)}
                    onMouseLeave={() => setIsDrawerBagHovered(false)}
                    onFocus={() => setIsDrawerBagHovered(true)}
                    onBlur={() => setIsDrawerBagHovered(false)}
                    style={{
                      backgroundColor: isDrawerBagHovered
                        ? '#B18B50'
                        : '#171512',
                      color: isDrawerBagHovered ? '#171512' : '#E8D5B2',
                    }}
                    className="flex min-h-[46px] items-center justify-center gap-2 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors"
                  >
                    <ShoppingBag
                      size={16}
                      style={{
                        color: isDrawerBagHovered ? '#171512' : '#E8D5B2',
                      }}
                    />

                    <span
                      style={{
                        color: isDrawerBagHovered ? '#171512' : '#E8D5B2',
                      }}
                      className="whitespace-nowrap tabular-nums"
                    >
                      Bag ({formatBadgeCount(cartCount)})
                    </span>
                  </Link>
                </div>

                {/* Brand Tagline & Social */}
                <div className="flex items-center justify-between pt-2 text-[#6E665B]">
                  <span className="text-[9.5px] font-medium uppercase tracking-[0.18em]">
                    Swift delivery · Great value
                  </span>

                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#171512] transition-colors hover:text-[#9A7A48]"
                  >
                    <span>Instagram</span>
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