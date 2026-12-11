import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Helmet } from 'react-helmet-async'
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Tag,
  Truck,
  Heart,
  ShieldCheck,
  Droplets,
  Sun,
  Moon,
  Gift,
} from 'lucide-react'

const SCENT_MOODS = [
  {
    id: 'fresh',
    label: 'Fresh & Crisp',
    icon: Sun,
    vibe: 'Clean Daytime Confidence',
    notes: 'Bright Citrus · Crisp Bergamot · Clean White Musk',
    description:
      'Effortless, airy scents made for warm mornings, workdays, and everyday freshness without feeling heavy.',
  },
  {
    id: 'floral',
    label: 'Soft Floral',
    icon: Droplets,
    vibe: 'Graceful & Uplifting',
    notes: 'Velvet Rose · Jasmine Petals · Powdery Iris',
    description:
      'Timeless floral blends that feel soft on the skin and leave a refined, compliment-worthy trail.',
  },
  {
    id: 'woody',
    label: 'Warm & Woody',
    icon: Moon,
    vibe: 'Rich Evening Presence',
    notes: 'Smooth Amber · Cedarwood · Spiced Vanilla',
    description:
      'Deep, comforting compositions designed for nights out, special occasions, and lasting projection.',
  },
  {
    id: 'gourmand',
    label: 'Sweet & Cozy',
    icon: Gift,
    vibe: 'Playful & Memorable',
    notes: 'Whipped Vanilla · Caramelized Amber · Tonka Bean',
    description:
      'Warm, inviting scents with subtle sweetness—ideal for signature wear or thoughtful gifting.',
  },
]

const PILLARS = [
  {
    icon: Sparkles,
    number: '01',
    title: 'Really Nice Fragrances',
    description:
      'Handpicked bottles with rich, balanced compositions that smell refined and stay memorable.',
  },
  {
    icon: Tag,
    number: '02',
    title: 'Affordable Prices',
    description:
      'Smell amazing without breaking the bank. Fair pricing lets you build a versatile scent wardrobe.',
  },
  {
    icon: Truck,
    number: '03',
    title: 'Swift Delivery',
    description:
      'Prompt processing and reliable dispatch so your new signature scent reaches your doorstep fast.',
  },
  {
    icon: ShieldCheck,
    number: '04',
    title: 'Curated With Care',
    description:
      'Every scent in our lineup is chosen for wearability, crowd appeal, and everyday confidence.',
  },
]

export default function About() {
  const [selectedMood, setSelectedMood] = useState(SCENT_MOODS[0])
  const [isPrimaryHovered, setIsPrimaryHovered] = useState(false)
  const [isBottomCtaHovered, setIsBottomCtaHovered] = useState(false)
  const prefersReducedMotion = useReducedMotion()

  const fadeUp = prefersReducedMotion
    ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
      }

  return (
    <>
      <Helmet>
        <title>About Us | Fay'sParfique</title>
        <meta
          name="description"
          content="About Fay'sParfique — really nice fragrances at affordable prices with swift delivery. Smell amazing without breaking the bank."
        />
      </Helmet>

      <main className="min-h-screen overflow-x-clip bg-[#F8F6F1] pb-24 font-sans text-[#171512] antialiased">
        {/* Editorial Hero Header */}
        <section className="relative overflow-hidden bg-[#11100E] px-4 py-16 text-center text-white sm:px-6 md:py-24">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C5A46D]/[0.07] blur-3xl" />
            <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full border border-[#C5A46D]/15 sm:h-72 sm:w-72" />
            <div className="absolute -bottom-28 -right-20 h-80 w-80 rounded-full border border-[#C5A46D]/15 sm:h-96 sm:w-96" />
          </div>

          <motion.div {...fadeUp} className="relative z-10 mx-auto max-w-2xl">
            <div className="mb-5 flex justify-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C5A46D]/45 bg-[#191714] text-[#C5A46D] shadow-[0_0_30px_rgba(197,164,109,0.15)]">
                <Sparkles size={20} strokeWidth={1.5} />
              </span>
            </div>

            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.28em] text-[#C5A46D] sm:text-xs">
              Our Story & Promise
            </p>

            <h1 className="font-serif text-4xl font-normal tracking-tight text-white sm:text-5xl md:text-[3.6rem] md:leading-[1.08]">
              Smell Amazing Without Breaking the Bank
            </h1>

            <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-white/75 sm:text-[15px] sm:leading-[1.8]">
              At Fay'sParfique, we sell really nice fragrances at affordable
              prices—backed by swift delivery straight to your door.
            </p>

            {/* Quick Value Strip */}
            <div className="mx-auto mt-8 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[#E8D5B2]">
                <Sparkles size={12} className="text-[#C5A46D]" />
                Curated Scents
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[#E8D5B2]">
                <Tag size={12} className="text-[#C5A46D]" />
                Affordable Prices
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[#E8D5B2]">
                <Truck size={12} className="text-[#C5A46D]" />
                Swift Delivery
              </span>
            </div>
          </motion.div>
        </section>

        {/* Main Content Container */}
        <section className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-8 sm:pt-12 lg:px-12">
          {/* Top Breadcrumb */}
          <div className="mb-7 flex items-center justify-between">
            <Link
              to="/shop"
              className="group inline-flex min-h-[38px] items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#6A635A] transition-colors hover:text-[#171512]"
            >
              <ArrowLeft
                size={14}
                className="transition-transform duration-200 group-hover:-translate-x-0.5"
              />
              <span>Back to Collection</span>
            </Link>
          </div>

          {/* Editorial Story & Why Shop With Us */}
          <div className="grid items-stretch gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-10">
            {/* Left Card: Brand Narrative */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col justify-between border border-[#E6DED2] bg-[#FCFBF8] p-6 shadow-[0_12px_32px_rgba(23,21,18,0.03)] sm:p-9"
            >
              <div>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="h-px w-6 bg-[#B18B50]" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
                    Who We Are
                  </p>
                </div>

                <h2 className="font-serif text-[1.8rem] font-normal leading-tight text-[#171512] sm:text-[2.15rem]">
                  Everyday Luxury Within Reach
                </h2>

                <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#5A5247] sm:text-[15px] sm:leading-[1.75]">
                  <p>
                    Fay'sParfique was built on a simple belief: smelling
                    unforgettable shouldn't require spending a fortune. We
                    bring together really nice fragrances that elevate your
                    daily routine, boost your confidence, and stay friendly to
                    your budget.
                  </p>
                  <p>
                    From crisp daytime signatures to warm, lingering evening
                    notes and thoughtful gift picks, every bottle in our store
                    is selected for pleasant wearability and genuine value.
                  </p>
                </div>

                <blockquote className="mt-6 border-l-2 border-[#B18B50] bg-[#F8F6F1] px-4 py-3.5 font-serif text-base italic text-[#2C2721] sm:text-lg">
                  “Great fragrance is the quietest way to leave a lasting
                  impression.”
                </blockquote>
              </div>

              <div className="mt-8 pt-2">
                <Link
                  to="/shop"
                  onMouseEnter={() => setIsPrimaryHovered(true)}
                  onMouseLeave={() => setIsPrimaryHovered(false)}
                  onFocus={() => setIsPrimaryHovered(true)}
                  onBlur={() => setIsPrimaryHovered(false)}
                  style={{
                    backgroundColor: isPrimaryHovered ? '#B18B50' : '#171512',
                    color: isPrimaryHovered ? '#171512' : '#E8D5B2',
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 px-7 text-xs font-semibold uppercase tracking-[0.16em] transition-all duration-200"
                >
                  <span
                    style={{ color: isPrimaryHovered ? '#171512' : '#E8D5B2' }}
                    className="whitespace-nowrap"
                  >
                    Shop the Collection
                  </span>
                  <ArrowRight
                    size={14}
                    style={{ color: isPrimaryHovered ? '#171512' : '#E8D5B2' }}
                  />
                </Link>
              </div>
            </motion.div>

            {/* Right Card: Three Core Commitments */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.5,
                delay: 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex flex-col justify-between border border-[#E6DED2] bg-[#FCFBF8] p-6 shadow-[0_12px_32px_rgba(23,21,18,0.03)] sm:p-9"
            >
              <div>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="h-px w-6 bg-[#B18B50]" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
                    Our Promise
                  </p>
                </div>

                <h2 className="font-serif text-[1.8rem] font-normal leading-tight text-[#171512] sm:text-[2.05rem]">
                  Why Shop With Us
                </h2>

                <div className="mt-6 space-y-5">
                  <div className="flex items-start gap-3.5 border-b border-[#EAE3D7] pb-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#DFD0B1] bg-[#F5F0E6] text-[#9A7A48]">
                      <Heart size={17} strokeWidth={1.6} />
                    </span>
                    <div>
                      <h3 className="font-serif text-lg font-normal text-[#171512]">
                        Handpicked Scents You'll Love
                      </h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#6E665B]">
                        Carefully curated fragrances chosen for balanced notes,
                        smooth projection, and everyday compliments.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 border-b border-[#EAE3D7] pb-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#DFD0B1] bg-[#F5F0E6] text-[#9A7A48]">
                      <Tag size={17} strokeWidth={1.6} />
                    </span>
                    <div>
                      <h3 className="font-serif text-lg font-normal text-[#171512]">
                        Affordable, Honest Pricing
                      </h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#6E665B]">
                        Own multiple scents for work, weekends, and special
                        nights without stretching your wallet.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#DFD0B1] bg-[#F5F0E6] text-[#9A7A48]">
                      <Truck size={17} strokeWidth={1.6} />
                    </span>
                    <div>
                      <h3 className="font-serif text-lg font-normal text-[#171512]">
                        Swift, Dependable Delivery
                      </h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#6E665B]">
                        Orders are packed with care and dispatched swiftly so
                        you enjoy your new scent right on time.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Interactive Scent Wardrobe Explorer */}
          <div className="mt-14 border border-[#E6DED2] bg-[#FCFBF8] p-6 shadow-[0_12px_32px_rgba(23,21,18,0.03)] sm:p-9">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <div className="mb-2.5 flex items-center gap-2.5">
                  <span className="h-px w-6 bg-[#B18B50]" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
                    Scent Discovery
                  </p>
                </div>
                <h2 className="font-serif text-[1.75rem] font-normal leading-tight text-[#171512] sm:text-[2.05rem]">
                  Explore by Scent Mood
                </h2>
              </div>

              <p className="max-w-md text-[13px] leading-relaxed text-[#6E665B]">
                Tap a scent family below to see the kind of notes and wear
                moments you'll find in our collection.
              </p>
            </div>

            {/* Interactive Mood Tabs */}
            <div
              role="tablist"
              aria-label="Fragrance mood categories"
              className="mt-6 flex flex-wrap gap-2.5"
            >
              {SCENT_MOODS.map((mood) => {
                const isActive = selectedMood.id === mood.id
                const MoodIcon = mood.icon
                return (
                  <button
                    key={mood.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedMood(mood)}
                    className={`relative inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors duration-200 ${
                      isActive
                        ? 'border-[#171512] text-[#E8D5B2]'
                        : 'border-[#DDD4C6] bg-[#F8F6F1] text-[#514A40] hover:border-[#B18B50] hover:text-[#171512]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeMoodPill"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-[#171512]"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      <MoodIcon size={14} />
                      <span>{mood.label}</span>
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Animated Mood Detail Panel */}
            <div className="mt-5 border border-[#EAE3D7] bg-[#F8F6F1] p-5 sm:p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedMood.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48]">
                      {selectedMood.vibe}
                    </p>
                    <h3 className="mt-1 font-serif text-xl font-normal text-[#171512]">
                      {selectedMood.notes}
                    </h3>
                    <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[#5A5247]">
                      {selectedMood.description}
                    </p>
                  </div>

                  <Link
                    to="/shop"
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#171512] underline decoration-[#B18B50] underline-offset-4 transition-colors hover:text-[#9A7A48]"
                  >
                    <span>Browse Scents</span>
                    <ArrowRight size={13} />
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Four Pillars */}
          <div className="mt-14 border-t border-[#E6DED2] pt-12">
            <div className="mb-7">
              <div className="mb-2.5 flex items-center gap-2.5">
                <span className="h-px w-6 bg-[#B18B50]" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
                  What We Stand For
                </p>
              </div>
              <h2 className="font-serif text-[1.75rem] font-normal leading-tight text-[#171512] sm:text-[2.05rem]">
                The Fay'sParfique Standard
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PILLARS.map(({ icon: Icon, number, title, description }, idx) => (
                <motion.div
                  key={title}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group border border-[#E6DED2] bg-[#FCFBF8] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B18B50]/70 hover:shadow-[0_12px_28px_rgba(23,21,18,0.05)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DED2] bg-[#F8F6F1] text-[#9A7A48] transition-colors group-hover:border-[#B18B50] group-hover:bg-[#171512] group-hover:text-[#E8D5B2]">
                      <Icon size={16} strokeWidth={1.6} />
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48] tabular-nums">
                      {number}
                    </span>
                  </div>

                  <h3 className="mt-4 font-serif text-lg font-normal text-[#171512]">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#6E665B]">
                    {description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Closing Editorial Banner */}
          <div className="mt-14 border border-[#E6DED2] bg-[#11100E] px-6 py-10 text-center text-white sm:px-10 sm:py-12">
            <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#C5A46D]">
              Ready to Find Your Scent?
            </p>
            <h2 className="mx-auto mt-2.5 max-w-xl font-serif text-2xl font-normal text-white sm:text-3xl">
              Shop With Us & Experience Swift Delivery
            </h2>
            <p className="mx-auto mt-2.5 max-w-md text-xs leading-relaxed text-white/70 sm:text-sm">
              Discover affordable, captivating fragrances curated to keep you
              smelling great every day.
            </p>
            <div className="mt-6">
              <Link
                to="/shop"
                onMouseEnter={() => setIsBottomCtaHovered(true)}
                onMouseLeave={() => setIsBottomCtaHovered(false)}
                onFocus={() => setIsBottomCtaHovered(true)}
                onBlur={() => setIsBottomCtaHovered(false)}
                style={{
                  backgroundColor: isBottomCtaHovered ? '#E8D5B2' : '#B18B50',
                  color: '#171512',
                }}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.16em] transition-all duration-200"
              >
                <span style={{ color: '#171512' }} className="whitespace-nowrap">
                  Explore Fragrances
                </span>
                <ArrowRight size={14} style={{ color: '#171512' }} />
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}