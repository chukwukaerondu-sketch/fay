import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Check, Mail, Sparkles } from 'lucide-react'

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

const quickScents = [
  'Oud',
  'Vanilla',
  'Bergamot',
  'Amber',
  'Lattafa',
]

const INSTAGRAM_URL =
  'https://www.instagram.com/fays_parfique?hvrq=ZHJ1czdvM2l2ZjNj&utm_source=qr'

export default function Footer() {
  const [email, setEmail] = useState('')
  const [submittedEmail, setSubmittedEmail] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitHovered, setIsSubmitHovered] = useState(false)

  const currentYear = new Date().getFullYear()

  const handleSubscribe = (e) => {
    e.preventDefault()
    const trimmed = email.trim()

    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage('Enter a valid email address.')
      return
    }

    setErrorMessage('')
    setSubmittedEmail(trimmed)
    setEmail('')
  }

  return (
    <footer
      aria-labelledby="footer-brand-heading"
      className="border-t border-[#26221C] bg-[#11100E] font-sans text-[#E8D5B2] antialiased"
    >
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8 sm:py-16 lg:px-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link
              to="/"
              className="group inline-flex items-center gap-3.5"
              aria-label="Fay'sParfique home"
            >
              <div className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-full border border-[#C5A46D]/60 bg-[#171512] p-1">
                <img
                  src={fayLogo}
                  alt="Fay's Parfique emblem"
                  className="h-full w-full rounded-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <div>
                <p
                  id="footer-brand-heading"
                  className="font-serif text-[24px] font-normal leading-none tracking-[0.06em] text-[#FCFBF8]"
                >
                  Fay&apos;s<span className="text-[#B18B50]">Parfique</span>
                </p>
                <p className="mt-1.5 text-[8px] font-medium uppercase tracking-[0.3em] text-[#A6977E]">
                  The Art of Fragrance
                </p>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-[#B6A992]">
              Really nice fragrances at affordable prices with swift delivery.
              Smell amazing without breaking the bank.
            </p>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {quickScents.map((term) => (
                <Link
                  key={term}
                  to={`/shop?search=${encodeURIComponent(term)}`}
                  className="rounded-full border border-[#2D2821] bg-[#171512] px-3 py-1 text-[11px] text-[#D7C4A3] transition-colors hover:border-[#B18B50] hover:text-[#FCFBF8]"
                >
                  {term}
                </Link>
              ))}
            </div>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-2">
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#B18B50]">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5">
              {storeLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-[13px] text-[#CBBBA0] transition-colors hover:text-[#FCFBF8]"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account & Bag Column */}
          <div className="lg:col-span-2">
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#B18B50]">
              Your Picks
            </h3>
            <ul className="mt-4 space-y-2.5">
              {customerLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-[13px] text-[#CBBBA0] transition-colors hover:text-[#FCFBF8]"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] text-[#CBBBA0] transition-colors hover:text-[#FCFBF8]"
                >
                  <span>Instagram</span>
                  <ArrowUpRight size={13} />
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter Column */}
          <div className="lg:col-span-4">
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#B18B50]">
              <Sparkles size={12} />
              <span>Restock Alerts</span>
            </div>

            <h3 className="mt-2 font-serif text-2xl font-normal text-[#FCFBF8]">
              First word on new drops
            </h3>

            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#A6977E]">
              Get notified when popular bottles restock or fresh batches land.
            </p>

            <form onSubmit={handleSubscribe} noValidate className="mt-4">
              <div className="flex items-stretch border border-[#2F2A22] bg-[#171512] focus-within:border-[#B18B50]">
                <span className="flex items-center pl-3.5 text-[#9A7A48]">
                  <Mail size={15} />
                </span>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (errorMessage) setErrorMessage('')
                  }}
                  placeholder="you@example.com"
                  aria-label="Email address for restock alerts"
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-[14px] text-[#FCFBF8] outline-none placeholder:text-[#7D715E]"
                />

                <button
                  type="submit"
                  onMouseEnter={() => setIsSubmitHovered(true)}
                  onMouseLeave={() => setIsSubmitHovered(false)}
                  onFocus={() => setIsSubmitHovered(true)}
                  onBlur={() => setIsSubmitHovered(false)}
                  style={{
                    backgroundColor: isSubmitHovered ? '#E8D5B2' : '#B18B50',
                    color: '#11100E',
                  }}
                  className="shrink-0 px-4 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors"
                >
                  <span style={{ color: '#11100E' }}>Join</span>
                </button>
              </div>

              {errorMessage && (
                <p role="alert" className="mt-2 text-xs text-[#E08A70]">
                  {errorMessage}
                </p>
              )}

              {submittedEmail && !errorMessage && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#E8D5B2]">
                  <Check size={13} className="text-[#B18B50]" />
                  <span>Added {submittedEmail} for restock updates.</span>
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Bottom Legal & Craft Strip */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#24201A] pt-6 text-center text-[11px] text-[#8E816C] sm:flex-row sm:text-left">
          <p>&copy; {currentYear} Fay&apos;sParfique. All rights reserved.</p>
          <p className="uppercase tracking-[0.16em] text-[10px]">
            Affordable Scents · Swift Delivery
          </p>
        </div>
      </div>
    </footer>
  )
}