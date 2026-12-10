import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Helmet } from 'react-helmet-async'
import {
  ArrowLeft,
  MessageCircle,
  Send,
  Copy,
  Check,
  Sparkles,
  Clock,
  Truck,
  AlertCircle,
} from 'lucide-react'

const WHATSAPP_NUMBER = '2347012387409'
const WHATSAPP_DISPLAY = '+234 701 238 7409'
const INSTAGRAM_URL =
  'https://www.instagram.com/fays_parfique?hvrq=ZHJ1czdvM2l2ZjNj&utm_source=qr'
const TIKTOK_URL =
  'https://www.tiktok.com/@faysscentique?_r=1&_t=ZS-9C6ddVtLj8x'

const inquiryTopics = [
  'Scent Recommendation',
  'Order & Delivery',
  'Gift & Occasion',
  'General Question',
]

function InstagramIcon({ size = 16, strokeWidth = 1.6, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

function TikTokIcon({ size = 18, strokeWidth = 1.6, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  )
}

export default function Contact() {
  const [name, setName] = useState('')
  const [phoneOrHandle, setPhoneOrHandle] = useState('')
  const [topic, setTopic] = useState(inquiryTopics[0])
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [submittedSummary, setSubmittedSummary] = useState(null)
  const [copiedPhone, setCopiedPhone] = useState(false)

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(WHATSAPP_DISPLAY)
      setCopiedPhone(true)
      setTimeout(() => setCopiedPhone(false), 1800)
    } catch {
      // Clipboard unavailable
    }
  }

  const handleWhatsAppSubmit = (e) => {
    e.preventDefault()

    if (!name.trim() || !message.trim()) {
      setFormError('Please enter your name and your message before sending.')
      return
    }

    setFormError('')

    const contactLine = phoneOrHandle.trim()
      ? `Contact: ${phoneOrHandle.trim()}\n`
      : ''

    const whatsappText = [
      "Hello Fay'sParfique! I'd like to reach out regarding an inquiry.",
      '',
      `Name: ${name.trim()}`,
      contactLine.trimEnd(),
      `Topic: ${topic}`,
      '',
      'Message:',
      message.trim(),
    ]
      .filter((line) => line !== undefined)
      .join('\n')

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      whatsappText
    )}`

    setSubmittedSummary({
      name: name.trim(),
      topic,
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    })

    const opened = window.open(url, '_blank', 'noopener,noreferrer')
    if (!opened) {
      window.location.href = url
    }
  }

  return (
    <>
      <Helmet>
        <title>Contact Us | Fay'sParfique</title>
        <meta
          name="description"
          content="Get in touch with Fay'sParfique on WhatsApp, Instagram, or TikTok for scent recommendations, orders, and delivery inquiries."
        />
      </Helmet>

      <main className="min-h-screen overflow-x-clip bg-[#F8F6F1] pb-20 text-[#171512]">
        {/* Editorial Dark Header */}
        <section className="relative overflow-hidden bg-[#11100E] px-4 py-12 text-center text-white sm:px-6 md:py-20">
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
                <Sparkles size={19} strokeWidth={1.5} />
              </span>
            </div>

            <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.34em] text-[#C5A46D] sm:mb-3 sm:text-[10px] sm:tracking-[0.4em]">
              Concierge & Inquiries
            </p>

            <h1 className="font-serif text-[34px] font-light tracking-wide text-white sm:text-5xl md:text-6xl">
              Get in Touch
            </h1>

            <p className="mx-auto mt-3.5 max-w-md text-[12.5px] leading-[1.8] text-white/60 sm:mt-5 sm:text-sm sm:leading-7">
              Looking for a signature scent, checking availability, or planning a
              gift? Reach us directly on WhatsApp or follow our latest drops.
            </p>
          </motion.div>
        </section>

        {/* Main Content */}
        <section className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-8 sm:pt-12 lg:px-12">
          <div className="mb-6 sm:mb-8">
            <Link
              to="/shop"
              className="inline-flex min-h-[36px] items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#777168] transition-colors hover:text-[#171512]"
            >
              <ArrowLeft size={14} />
              <span>Back to Collection</span>
            </Link>
          </div>

          <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
            {/* Left Column: Direct Channels & Store Info */}
            <div className="space-y-5">
              <div>
                <div className="mb-1.5 flex items-center gap-2.5">
                  <span className="h-px w-6 bg-[#B18B50]" />
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.26em] text-[#A18454]">
                    Direct Channels
                  </p>
                </div>
                <h2 className="font-serif text-2xl font-normal text-[#171512] sm:text-3xl">
                  Connect with Fay'sParfique
                </h2>
              </div>

              {/* WhatsApp Card */}
              <div className="border border-[#E6DED2] bg-[#FCFBF8] p-5 shadow-[0_12px_32px_rgba(23,21,18,0.03)] sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#DFD0B1] bg-[#F5F0E6] text-[#A18454]">
                      <MessageCircle size={18} strokeWidth={1.6} />
                    </span>
                    <div>
                      <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#A18454]">
                        Fastest Response
                      </p>
                      <h3 className="font-serif text-xl font-normal text-[#171512]">
                        WhatsApp Concierge
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    aria-label="Copy WhatsApp phone number"
                    className="inline-flex min-h-[34px] items-center gap-1.5 border border-[#DDD4C6] bg-[#F8F6F1] px-2.5 text-[10px] font-medium text-[#514A40] transition-colors hover:border-[#B18B50] hover:text-[#171512]"
                  >
                    {copiedPhone ? (
                      <>
                        <Check size={12} className="text-[#5E825A]" />
                        <span className="text-[#5E825A]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-3 text-sm font-medium text-[#171512] tabular-nums">
                  {WHATSAPP_DISPLAY}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-[#756C60]">
                  Chat directly for scent guidance, order confirmations, and
                  delivery coordination.
                </p>

                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    "Hello Fay'sParfique! I'd like to inquire about a fragrance."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#171512] px-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2] transition-all hover:bg-[#B18B50] hover:text-[#171512]"
                >
                  <MessageCircle size={15} />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>

              {/* Social Links Grid (Instagram & TikTok) */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between border border-[#E6DED2] bg-[#FCFBF8] p-5 transition-all hover:border-[#B18B50] hover:shadow-[0_12px_28px_rgba(23,21,18,0.05)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DED2] bg-[#F8F6F1] text-[#A18454] transition-colors group-hover:border-[#B18B50] group-hover:bg-[#171512] group-hover:text-[#E8D5B2]">
                        <InstagramIcon size={16} strokeWidth={1.6} />
                      </span>
                      <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#A18454]">
                        Instagram
                      </span>
                    </div>

                    <h3 className="mt-3.5 font-serif text-lg font-normal text-[#171512]">
                      @fays_parfique
                    </h3>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#756C60]">
                      Bottle showcases, restock alerts, and curated scent edits.
                    </p>
                  </div>

                  <span className="mt-4 inline-block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#171512] underline decoration-[#B18B50]/60 underline-offset-4 group-hover:text-[#A18454]">
                    Visit Instagram →
                  </span>
                </a>

                <a
                  href={TIKTOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between border border-[#E6DED2] bg-[#FCFBF8] p-5 transition-all hover:border-[#B18B50] hover:shadow-[0_12px_28px_rgba(23,21,18,0.05)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DED2] bg-[#F8F6F1] text-[#A18454] transition-colors group-hover:border-[#B18B50] group-hover:bg-[#171512] group-hover:text-[#E8D5B2]">
                        <TikTokIcon size={16} strokeWidth={1.6} />
                      </span>
                      <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#A18454]">
                        TikTok
                      </span>
                    </div>

                    <h3 className="mt-3.5 font-serif text-lg font-normal text-[#171512]">
                      @fayscentique
                    </h3>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#756C60]">
                      Scent breakdowns, wear notes, and unboxing moments.
                    </p>
                  </div>

                  <span className="mt-4 inline-block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#171512] underline decoration-[#B18B50]/60 underline-offset-4 group-hover:text-[#A18454]">
                    Visit TikTok →
                  </span>
                </a>
              </div>

              {/* Service Highlights */}
              <div className="grid grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2">
                <div className="flex items-start gap-3 border border-[#EAE3D7] bg-[#FCFBF8] p-4">
                  <Clock
                    size={17}
                    strokeWidth={1.5}
                    className="mt-0.5 shrink-0 text-[#B18B50]"
                  />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#171512]">
                      Prompt Replies
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#756C60]">
                      Direct assistance via WhatsApp & social DMs.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 border border-[#EAE3D7] bg-[#FCFBF8] p-4">
                  <Truck
                    size={17}
                    strokeWidth={1.5}
                    className="mt-0.5 shrink-0 text-[#B18B50]"
                  />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#171512]">
                      Tailored Delivery
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#756C60]">
                      Dispatch arrangements confirmed per location.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Message Form */}
            <div className="border border-[#E6DED2] bg-[#FCFBF8] p-5 shadow-[0_18px_45px_rgba(23,21,18,0.04)] sm:p-8">
              <div className="mb-5 flex items-center gap-3 sm:mb-6">
                <span className="h-px w-6 bg-[#B18B50]" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#A18454]">
                  Send a Note
                </p>
              </div>

              <h2 className="font-serif text-2xl font-normal text-[#171512] sm:text-3xl">
                Start a Conversation
              </h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#756C60]">
                Fill out your details below and we'll format your message
                straight into WhatsApp.
              </p>

              <form
                onSubmit={handleWhatsAppSubmit}
                noValidate
                className="mt-6 space-y-4"
              >
                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 border border-[#E2B8B0] bg-[#FDF4F2] px-3.5 py-2.5 text-[11.5px] leading-snug text-[#9C4A3B]"
                  >
                    <AlertCircle
                      size={15}
                      className="mt-0.5 shrink-0 text-[#9C4A3B]"
                    />
                    <span>{formError}</span>
                  </div>
                )}

                {submittedSummary && !formError && (
                  <div className="border border-[#C9DBC7] bg-[#F3F8F2] px-3.5 py-3 text-[11.5px] leading-relaxed text-[#3D5C39]">
                    <p className="font-semibold">
                      Ready on WhatsApp for {submittedSummary.name}
                    </p>
                    <p className="mt-0.5 text-[11px] opacity-85">
                      Topic: {submittedSummary.topic} · Prepared at{' '}
                      {submittedSummary.time}. If WhatsApp didn't open, tap
                      Send again.
                    </p>
                  </div>
                )}

                {/* Topic Pills */}
                <div>
                  <span className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]">
                    How Can We Help?
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {inquiryTopics.map((item) => {
                      const active = topic === item
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setTopic(item)}
                          className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-[10.5px] transition-all ${
                            active
                              ? 'border-[#171512] bg-[#171512] font-medium text-[#E8D5B2]'
                              : 'border-[#DDD4C6] bg-[#F8F6F1] text-[#514A40] hover:border-[#B18B50]'
                          }`}
                        >
                          {item}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Name & Phone/Handle */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                    >
                      Your Name <span className="text-[#9C4A3B]">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value)
                        if (formError) setFormError('')
                      }}
                      placeholder="e.g. Tolu Adeyemi"
                      className="mt-1.5 h-11 w-full border border-[#DDD4C6] bg-[#F8F6F1] px-3.5 text-base text-[#171512] placeholder-[#9B9285] transition-colors focus:border-[#B18B50] focus:bg-white focus:outline-none sm:text-[13px]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-handle"
                      className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                    >
                      Phone or @Handle (Optional)
                    </label>
                    <input
                      id="contact-handle"
                      type="text"
                      value={phoneOrHandle}
                      onChange={(e) => setPhoneOrHandle(e.target.value)}
                      placeholder="e.g. 0802 000 0000"
                      className="mt-1.5 h-11 w-full border border-[#DDD4C6] bg-[#F8F6F1] px-3.5 text-base text-[#171512] placeholder-[#9B9285] transition-colors focus:border-[#B18B50] focus:bg-white focus:outline-none sm:text-[13px]"
                    />
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                  >
                    Message <span className="text-[#9C4A3B]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value)
                      if (formError) setFormError('')
                    }}
                    placeholder="Tell us the fragrance notes or occasion you have in mind, or ask about an order..."
                    className="mt-1.5 w-full resize-none border border-[#DDD4C6] bg-[#F8F6F1] p-3.5 text-base text-[#171512] placeholder-[#9B9285] transition-colors focus:border-[#B18B50] focus:bg-white focus:outline-none sm:text-[13px]"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="mt-2 flex min-h-[52px] w-full items-center justify-center gap-2.5 bg-[#171512] px-6 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2] shadow-[0_10px_24px_rgba(23,21,18,0.12)] transition-all duration-200 hover:bg-[#B18B50] hover:text-[#171512]"
                >
                  <Send size={15} />
                  <span>Send via WhatsApp</span>
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}