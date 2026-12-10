import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Truck,
  Pause,
  Play,
} from 'lucide-react'

const slides = [
  {
    id: 1,
    eyebrow: 'THE ART OF EVERYDAY LUXURY',
    title: 'Smell amazing.',
    highlight: 'Spend beautifully.',
    description:
      'Discover captivating fragrances at accessible prices. Your next signature scent is closer than you think.',
    notes: 'Saffron · Warm Amber · Velvet Oud',
    primary: 'Explore fragrances',
    secondary: 'Our story',
    secondaryLink: '/about',
    image:
      'https://www.olfactoryfactoryllc.com/cdn/shop/files/download_f6d07577-a2d8-436e-9a4c-4d98230d4d90.jpg?v=1771088414',
    imageAlt: 'Black and gold luxury perfume flacon on a warm neutral pedestal',
    number: '01',
  },
  {
    id: 2,
    eyebrow: 'YOUR SCENT. YOUR IDENTITY.',
    title: 'Leave a little',
    highlight: 'fragrance behind.',
    description:
      'From soft and intimate to bold and unforgettable, find a composition that feels uniquely yours.',
    notes: 'Damask Rose · Bergamot · Sandalwood',
    primary: 'Find your fragrance',
    secondary: 'Get in touch',
    secondaryLink: '/contact',
    image:
      'https://ephyr.ca/cdn/shop/files/CliveChristianXFeminine_6.jpg?v=1770504344&width=1500',
    imageAlt: 'Dark glass fragrance bottle accented with gold detailing',
    number: '02',
  },
  {
    id: 3,
    eyebrow: 'LUXURY, DELIVERED',
    title: 'Your favourites,',
    highlight: 'at your doorstep.',
    description:
      'Shop effortlessly and enjoy swift delivery. Beautiful fragrances, delivered with care and convenience.',
    notes: 'Madagascar Vanilla · White Musk · Cedar',
    primary: 'Shop now',
    secondary: 'Delivery enquiries',
    secondaryLink: '/contact',
    image:
      'https://yasminfragrances.com/cdn/shop/files/5126cfcd-f06f-46d7-9c81-1476ea98721c.png?v=1779390042',
    imageAlt: 'Obsidian perfume bottle with gold cap in an editorial setting',
    number: '03',
  },
]

const slideDuration = 6000
const SWIPE_THRESHOLD = 45

export default function Banner() {
  const [activeSlide, setActiveSlide] = useState(0)
  const [isHovered, setIsHovered] = useState(false)
  const [manualPause, setManualPause] = useState(false)
  const [touchStartX, setTouchStartX] = useState(null)

  const paused = isHovered || manualPause
  const currentSlide = slides[activeSlide]

  const nextSlide = useCallback(() => {
    setActiveSlide((current) => (current + 1) % slides.length)
  }, [])

  const previousSlide = useCallback(() => {
    setActiveSlide((current) =>
      current === 0 ? slides.length - 1 : current - 1
    )
  }, [])

  useEffect(() => {
    if (paused) return
    const timer = setInterval(nextSlide, slideDuration)
    return () => clearInterval(timer)
  }, [paused, activeSlide, nextSlide])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') nextSlide()
      if (e.key === 'ArrowLeft') previousSlide()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [nextSlide, previousSlide])

  // Mobile swipe support
  const handleTouchStart = (e) => {
    setTouchStartX(e.touches[0].clientX)
    setIsHovered(true)
  }

  const handleTouchEnd = (e) => {
    if (touchStartX === null) return
    const deltaX = touchStartX - e.changedTouches[0].clientX

    if (deltaX > SWIPE_THRESHOLD) nextSlide()
    else if (deltaX < -SWIPE_THRESHOLD) previousSlide()

    setTouchStartX(null)
    setIsHovered(false)
  }

  return (
    <section
      className="relative w-full overflow-hidden bg-[#100E0B] text-white select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-roledescription="carousel"
      aria-label="Fay's Parfique featured fragrances"
    >
      <div className="relative flex flex-col justify-between min-h-[calc(100svh-104px)] sm:min-h-[490px] lg:min-h-[480px]">

        {/* Background Slides */}
        <AnimatePresence mode="sync">
          <motion.div
            key={currentSlide.id}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: 'easeInOut' }}
          >
            {/* Mobile: upper showcase zone keeps perfume bottle crisp & visible above text */}
            <motion.img
              src={currentSlide.image}
              alt={currentSlide.imageAlt}
              className="w-full h-[54%] sm:h-full object-cover object-[center_28%] sm:object-[68%_center]"
              initial={{ scale: 1.07 }}
              animate={{ scale: 1 }}
              transition={{ duration: 6.5, ease: 'linear' }}
            />

            {/* Mobile bottom-fade vignette into editorial dark stage */}
            <div
              className="absolute inset-0 sm:hidden"
              style={{
                background:
                  'linear-gradient(180deg, rgba(16,14,11,0.38) 0%, rgba(16,14,11,0.12) 26%, rgba(16,14,11,0.88) 48%, #100E0B 56%)',
              }}
            />

            {/* Desktop left-to-right editorial overlays */}
            <div className="hidden sm:block absolute inset-0 bg-black/25" />
            <div className="hidden sm:block absolute inset-0 bg-gradient-to-r from-[#100E0B] via-[#100E0B]/88 to-transparent" />
            <div className="hidden sm:block absolute inset-0 bg-gradient-to-t from-[#100E0B]/70 via-transparent to-transparent" />
          </motion.div>
        </AnimatePresence>

        {/* Subtle Architectural Hairline Border */}
        <div className="pointer-events-none absolute inset-2.5 sm:inset-5 border border-[#C5A46D]/15 z-10" />

        {/* Top Slide Counter */}
        <div className="relative z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 pt-4 sm:px-10 sm:pt-7 lg:px-16">
          <span className="inline-flex items-center gap-1.5 bg-[#100E0B]/60 backdrop-blur-md sm:bg-transparent sm:backdrop-blur-none px-2.5 py-1 sm:p-0 border border-[#C5A46D]/25 sm:border-none text-[8.5px] sm:text-[9px] uppercase tracking-[0.24em] text-[#E8D5B2] font-medium">
            <span className="h-1 w-1 rounded-full bg-[#C5A46D] sm:hidden" />
            Fay's Parfique · Curated Scents
          </span>

          <div className="flex items-center gap-2 bg-[#100E0B]/60 backdrop-blur-md sm:bg-transparent sm:backdrop-blur-none px-2.5 py-1 sm:p-0 border border-white/10 sm:border-none text-[10px] tracking-[0.22em] text-white/70">
            <span className="text-[#D7BC8D] font-semibold">{currentSlide.number}</span>
            <span className="h-px w-4 sm:w-5 bg-[#C5A46D]/40" />
            <span>0{slides.length}</span>
          </div>
        </div>

        {/* Spacer on mobile so the bottle in the upper half breathes cleanly */}
        <div className="h-[155px] xs:h-[185px] sm:hidden shrink-0" aria-hidden="true" />

        {/* Main Content */}
        <div className="relative z-20 mx-auto my-auto w-full max-w-[1440px] px-5 pt-2 pb-4 sm:px-10 sm:py-7 lg:px-16">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[600px]"
            >
              {/* Eyebrow */}
              <div className="mb-2.5 sm:mb-4 flex items-center gap-2.5 sm:gap-3">
                <span className="h-px w-6 sm:w-8 bg-[#C5A46D]" />
                <span className="text-[8.5px] sm:text-[10px] font-medium uppercase tracking-[0.26em] text-[#D7BC8D]">
                  {currentSlide.eyebrow}
                </span>
              </div>

              {/* Heading */}
              <h1 className="font-serif text-[32px] xs:text-[36px] font-normal leading-[1.08] tracking-[-0.025em] sm:text-[48px] md:text-[54px] lg:text-[60px]">
                {currentSlide.title}
                <span className="mt-0.5 sm:mt-1 block italic text-[#D7BC8D]">
                  {currentSlide.highlight}
                </span>
              </h1>

              {/* Description */}
              <p className="mt-3 sm:mt-4 max-w-[440px] text-[12.5px] font-light leading-[1.68] sm:leading-[1.75] tracking-wide text-white/75 sm:text-[13.5px]">
                {currentSlide.description}
              </p>

              {/* Olfactory Notes Pill */}
              <div className="mt-3 inline-flex items-center gap-2 border-l-2 border-[#C5A46D] pl-2.5 py-0.5 text-[11px] font-serif italic tracking-[0.05em] text-[#E8D5B2]/90">
                <span className="not-italic font-sans text-[8.5px] uppercase tracking-[0.2em] text-[#C5A46D]">
                  Notes:
                </span>
                <span>{currentSlide.notes}</span>
              </div>

              {/* Action Buttons (Side-by-side 2-col grid on mobile for thumb reach & compact height) */}
              <div className="mt-5 sm:mt-6 grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
                <Link
                  to="/shop"
                  className="group inline-flex min-h-[46px] items-center justify-center gap-2 sm:gap-4 bg-[#C5A46D] px-3.5 sm:px-6 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#17130E] transition-all duration-300 hover:bg-[#E1C99E] active:scale-[0.98]"
                >
                  <span className="truncate">{currentSlide.primary}</span>
                  <ArrowUpRight
                    size={14}
                    className="shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </Link>

                <Link
                  to={currentSlide.secondaryLink}
                  className="group inline-flex min-h-[46px] items-center justify-center gap-2 sm:gap-3 border border-white/25 bg-white/[0.04] backdrop-blur-xs px-3.5 sm:px-6 text-[9.5px] sm:text-[10px] font-medium uppercase tracking-[0.14em] sm:tracking-[0.16em] text-white transition-all duration-300 hover:border-[#C5A46D] hover:bg-white/10 active:scale-[0.98]"
                >
                  <span className="truncate">{currentSlide.secondary}</span>
                  <ArrowRight
                    size={13}
                    className="shrink-0 text-[#D7BC8D] transition-transform duration-300 group-hover:translate-x-1"
                  />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Bar: Trust Indicators + Slide Controls */}
        <div className="relative z-20 mx-auto w-full max-w-[1440px] px-5 pb-4 sm:px-10 sm:pb-6 lg:px-16">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 border-t border-white/15 pt-3.5 sm:pt-4">

            {/* Trust Indicators */}
            <div className="flex items-center justify-between sm:justify-start gap-x-6">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Sparkles size={13} className="text-[#D7BC8D] shrink-0" />
                <span className="text-[8.5px] sm:text-[9px] uppercase tracking-[0.15em] text-white/75">
                  Affordable luxury
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <Truck size={14} className="text-[#D7BC8D] shrink-0" />
                <span className="text-[8.5px] sm:text-[9px] uppercase tracking-[0.15em] text-white/75">
                  Swift delivery
                </span>
              </div>
            </div>

            {/* Progress Bars & Controls */}
            <div className="flex items-center justify-between sm:justify-end gap-5">
              <div className="flex items-center gap-3.5">
                {slides.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlide(index)}
                    aria-label={`Go to slide ${index + 1}`}
                    aria-current={activeSlide === index ? 'true' : undefined}
                    className="group flex items-center gap-2 py-1.5"
                  >
                    <span
                      className={`text-[9px] tracking-widest transition-colors ${
                        activeSlide === index
                          ? 'text-[#D7BC8D] font-semibold'
                          : 'text-white/45 group-hover:text-white/80'
                      }`}
                    >
                      {slide.number}
                    </span>

                    <span className="relative h-[2px] w-8 overflow-hidden bg-white/25 sm:w-10">
                      {activeSlide === index && (
                        <motion.span
                          key={`${activeSlide}-${paused}`}
                          className="absolute inset-y-0 left-0 bg-[#D7BC8D]"
                          initial={{ width: '0%' }}
                          animate={{ width: paused ? '100%' : '100%' }}
                          transition={{
                            duration: paused ? 0 : slideDuration / 1000,
                            ease: 'linear',
                          }}
                        />
                      )}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setManualPause((p) => !p)}
                  aria-label={manualPause ? 'Play slideshow' : 'Pause slideshow'}
                  className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center border border-white/25 text-white/80 transition hover:border-[#C5A46D] hover:text-[#D7BC8D] active:scale-95"
                >
                  {manualPause ? <Play size={13} /> : <Pause size={13} />}
                </button>

                <button
                  type="button"
                  onClick={previousSlide}
                  aria-label="Previous slide"
                  className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center border border-white/25 transition hover:border-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#17130E] active:scale-95"
                >
                  <ChevronLeft size={16} />
                </button>

                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next slide"
                  className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center border border-white/25 transition hover:border-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#17130E] active:scale-95"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  )
}