import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, ArrowUpRight, Check, Mail, Sparkles } from 'lucide-react'

import fayLogo from '../assets/faylogo.webp'

const storeLinks = [
  { name: 'Home', path: '/' },
  { name: 'Shop All', path: '/shop' },
  { name: 'About Us', path: '/about' },
  { name: 'Contact', path: '/contact' },
]

const customerLinks = [
  { name: 'Wishlist', path: '/wishlist' },
  { name: 'Shopping Bag', path: '/cart' },
]

const quickScents = ['Oud', 'Vanilla', 'Bergamot', 'Amber', 'Lattafa']

const INSTAGRAM_URL =
  'https://www.instagram.com/fays_parfique?hvrq=ZHJ1czdvM2l2ZjNj&utm_source=qr'

export default function Footer() {
  const [email, setEmail] = useState('')
  const [submittedEmail, setSubmittedEmail] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const currentYear = new Date().getFullYear()

  const handleSubscribe = (e) => {
    e.preventDefault()
    const trimmed = email.trim()

    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMessage('Please enter a valid email address.')
      return
    }

    setErrorMessage('')
    setSubmittedEmail(trimmed)
    setEmail('')
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer
      aria-labelledby="footer-brand-heading"
      className="relative overflow-hidden border-t border-[#2A241C] bg-[#0D0C0A] font-sans text-[#E8D5B2] antialiased"
    >
      {/* Top Luxury Gold Hairline Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C5A46D]/60 to-transparent"
      />

      {/* Subtle Ambient Warm Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[600px] -translate-x-1/2 rounded-full bg-[#B18B50]/[0.06] blur-3xl"
      />

      <div className="relative mx-auto max-w-[1440px] px-5 pt-14 pb-10 sm:px-8 sm:pt-16 lg:px-14 lg:pt-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link
              to="/"
              className="group inline-flex items-center gap-4 focus:outline-none"
              aria-label="Fay's Parfique home"
            >
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-[#C5A46D]/70 bg-[#161411] p-1 shadow-[0_0_20px_rgba(197,164,109,0.12)] transition-all duration-500 group-hover:border-[#E8D5B2] group-hover:shadow-[0_0_25px_rgba(197,164,109,0.25)]">
                <img
                  src={fayLogo}
                  alt="Fay's Parfique emblem"
                  className="h-full w-full rounded-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>

              <div>
                <p
                  id="footer-brand-heading"
                  className="font-serif text-[26px] font-normal leading-none tracking-[0.06em] text-[#FCFBF8]"
                >
                  Fay's<span className="text-[#C5A46D]">Parfique</span>
                </p>
                <p className="mt-2 text-[9px] font-medium uppercase tracking-[0.34em] text-[#A6977E]">
                  The Art of Fragrance
                </p>
              </div>
            </Link>

            <p className="mt-5 max-w-sm text-[13.5px] leading-relaxed text-[#B8AB96]">
              Curated luxury fragrances at accessible prices with swift doorstep
              delivery. Experience unforgettable scent profiles without compromise.
            </p>

            {/* Olfactory Note Quick-Filters */}
            <div className="mt-6">
              <p className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#8E816C]">
                Popular Notes & Houses
              </p>
              <div className="flex flex-wrap gap-2">
                {quickScents.map((term) => (
                  <Link
                    key={term}
                    to={`/shop?search=${encodeURIComponent(term)}`}
                    className="rounded-full border border-[#2C261E] bg-[#151310] px-3.5 py-1.5 text-[11.5px] tracking-wide text-[#D7C4A3] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C5A46D] hover:bg-[#1E1B16] hover:text-[#FCFBF8] active:translate-y-0"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile Side-by-Side Links Wrapper (2 Columns on Mobile, Split on Desktop) */}
          <div className="grid grid-cols-2 gap-8 border-y border-[#1F1C17] py-8 md:border-y-0 md:py-0 lg:col-span-4 lg:gap-6">
            {/* Navigation Column */}
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#C5A46D]">
                Explore
              </h3>
              <ul className="mt-4 space-y-3">
                {storeLinks.map((link) => (
                  <li key={link.path}>
                    <Link
                      to={link.path}
                      className="group inline-flex items-center py-0.5 text-[13.5px] text-[#CBBBA0] transition-colors duration-200 hover:text-[#FCFBF8]"
                    >
                      <span className="relative">
                        {link.name}
                        <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-[#C5A46D] transition-all duration-300 group-hover:w-full" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Account & Social Column */}
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#C5A46D]">
                Client Care
              </h3>
              <ul className="mt-4 space-y-3">
                {customerLinks.map((link) => (
                  <li key={link.path}>
                    <Link
                      to={link.path}
                      className="group inline-flex items-center py-0.5 text-[13.5px] text-[#CBBBA0] transition-colors duration-200 hover:text-[#FCFBF8]"
                    >
                      <span className="relative">
                        {link.name}
                        <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-[#C5A46D] transition-all duration-300 group-hover:w-full" />
                      </span>
                    </Link>
                  </li>
                ))}
                <li>
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1.5 py-0.5 text-[13.5px] text-[#CBBBA0] transition-colors duration-200 hover:text-[#FCFBF8]"
                  >
                    <span className="relative">
                      Instagram
                      <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-[#C5A46D] transition-all duration-300 group-hover:w-full" />
                    </span>
                    <ArrowUpRight
                      size={14}
                      className="text-[#C5A46D] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Newsletter / VIP Restock Card */}
          <div className="md:col-span-2 lg:col-span-4">
            <div className="rounded-xl border border-[#26211A] bg-[#14120F]/90 p-5 sm:p-6">
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-[#C5A46D]">
                <Sparkles size={13} />
                <span>Private Restock List</span>
              </div>

              <h3 className="mt-2 font-serif text-2xl font-normal tracking-wide text-[#FCFBF8]">
                First word on new drops
              </h3>

              <p className="mt-1.5 text-[13px] leading-relaxed text-[#A6977E]">
                Receive priority alerts when signature bottles restock or fresh
                batches arrive.
              </p>

              <form onSubmit={handleSubscribe} noValidate className="mt-5">
                <div className="flex min-h-[46px] items-stretch overflow-hidden rounded-lg border border-[#322C23] bg-[#0D0C0A] transition-colors duration-200 focus-within:border-[#C5A46D]">
                  <span
                    aria-hidden="true"
                    className="flex items-center pl-3.5 text-[#9A7A48]"
                  >
                    <Mail size={16} />
                  </span>

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (errorMessage) setErrorMessage('')
                    }}
                    placeholder="Enter your email..."
                    aria-label="Email address for restock alerts"
                    className="min-w-0 flex-1 bg-transparent px-3 text-[14px] text-[#FCFBF8] outline-none placeholder:text-[#736755]"
                  />

                  <button
                    type="submit"
                    className="shrink-0 bg-[#C5A46D] px-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0D0C0A] transition-all duration-200 hover:bg-[#E8D5B2] active:scale-[0.98]"
                  >
                    Join
                  </button>
                </div>

                {errorMessage && (
                  <p role="alert" className="mt-2.5 text-xs text-[#E58E73]">
                    {errorMessage}
                  </p>
                )}

                {submittedEmail && !errorMessage && (
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[#E8D5B2]">
                    <Check size={14} className="shrink-0 text-[#C5A46D]" />
                    <span>
                      You're on the list ({submittedEmail}).
                    </span>
                  </p>
                )}
              </form>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Back-to-Top Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#1F1C17] pt-6 text-[11.5px] text-[#8E816C] sm:flex-row">
          <p>© {currentYear} Fay'sParfique. All rights reserved.</p>

          <div className="flex items-center gap-6">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#A6977E]">
              Luxury Scents · Swift Delivery
            </span>

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="group inline-flex items-center gap-1.5 rounded-full border border-[#2A241C] bg-[#14120F] px-3 py-1.5 text-[10.5px] uppercase tracking-[0.16em] text-[#CBBBA0] transition-all duration-200 hover:border-[#C5A46D] hover:text-[#FCFBF8]"
            >
              <span>Top</span>
              <ArrowUp
                size={12}
                className="text-[#C5A46D] transition-transform duration-200 group-hover:-translate-y-0.5"
              />
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}