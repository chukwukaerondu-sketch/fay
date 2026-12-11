import { useState, useRef } from 'react'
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
  ExternalLink,
} from 'lucide-react'

const WHATSAPP_NUMBER = '2347012387409'
const WHATSAPP_DISPLAY = '+234 701 238 7409'
const INSTAGRAM_URL =
  'https://www.instagram.com/fays_parfique?hvrq=ZHJ1czdvM2l2ZjNj&utm_source=qr'
const TIKTOK_URL =
  'https://www.tiktok.com/@faysscentique?_r=1&_t=ZS-9C6ddVtLj8x'

const MAX_MESSAGE_LENGTH = 600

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

function buildWhatsAppMessage({ name, phoneOrHandle, topic, message }) {
  const lines = [
    "Hello Fay'sParfique! I'd like to reach out regarding an inquiry.",
    '',
    `Name: ${name.trim()}`,
  ]

  if (phoneOrHandle.trim()) {
    lines.push(`Contact: ${phoneOrHandle.trim()}`)
  }

  lines.push(`Topic: ${topic}`, '', 'Message:', message.trim())
  return lines.join('\n')
}

export default function Contact() {
  const [name, setName] = useState('')
  const [phoneOrHandle, setPhoneOrHandle] = useState('')
  const [topic, setTopic] = useState(inquiryTopics[0])
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [submittedSummary, setSubmittedSummary] = useState(null)
  const [copiedPhone, setCopiedPhone] = useState(false)
  const [copiedMessage, setCopiedMessage] = useState(false)
  const [isWaHovered, setIsWaHovered] = useState(false)

  const nameInputRef = useRef(null)
  const messageInputRef = useRef(null)

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(WHATSAPP_DISPLAY)
      setCopiedPhone(true)
      setTimeout(() => setCopiedPhone(false), 1800)
    } catch {
      // Clipboard unavailable
    }
  }

  const formattedMessage = buildWhatsAppMessage({
    name: name || 'Your Name',
    phoneOrHandle,
    topic,
    message: message || 'Your inquiry message...',
  })

  const handleCopyFormattedMessage = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage)
      setCopiedMessage(true)
      setTimeout(() => setCopiedMessage(false), 1800)
    } catch {
      // Clipboard unavailable
    }
  }

  const submitForm = () => {
    if (!name.trim()) {
      setFormError('Please enter your name before sending.')
      nameInputRef.current?.focus()
      return
    }

    if (!message.trim()) {
      setFormError('Please enter your message before sending.')
      messageInputRef.current?.focus()
      return
    }

    setFormError('')

    const whatsappText = buildWhatsAppMessage({
      name,
      phoneOrHandle,
      topic,
      message,
    })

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

  const handleWhatsAppSubmit = (e) => {
    e.preventDefault()
    submitForm()
  }

  const handleTextareaKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      submitForm()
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

      <main className="min-h-screen overflow-x-clip bg-[#F8F6F1] pb-24 font-sans text-[#171512] antialiased">
        {/* Editorial Dark Header */}
        <section className="relative overflow-hidden bg-[#11100E] px-4 py-14 text-center text-white sm:px-6 md:py-20">
          <div className="pointer-events-none absolute inset-0 opacity-[0.08]">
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

            <p className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.26em] text-[#C5A46D] sm:text-xs sm:tracking-[0.3em]">
              Concierge & Inquiries
            </p>

            <h1 className="font-serif text-4xl font-normal tracking-tight text-white sm:text-5xl md:text-[3.5rem] md:leading-[1.1]">
              Get in Touch
            </h1>

            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/70 sm:text-[15px] sm:leading-[1.75]">
              Looking for a signature scent, checking availability, or planning a
              gift? Reach us directly on WhatsApp or follow our latest drops.
            </p>
          </motion.div>
        </section>

        {/* Main Content */}
        <section className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-8 sm:pt-12 lg:px-12">
          <div className="mb-6 flex items-center justify-between sm:mb-8">
            <Link
              to="/shop"
              className="inline-flex min-h-[38px] items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#6A635A] transition-colors hover:text-[#171512]"
            >
              <ArrowLeft size={14} />
              <span>Back to Collection</span>
            </Link>
          </div>

          <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
            {/* Left Column: Direct Channels & Store Info */}
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-center gap-2.5">
                  <span className="h-px w-6 bg-[#B18B50]" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
                    Direct Channels
                  </p>
                </div>
                <h2 className="font-serif text-[1.75rem] font-normal leading-tight text-[#171512] sm:text-[2rem]">
                  Connect with Fay'sParfique
                </h2>
              </div>

              {/* WhatsApp Card */}
              <div className="border border-[#E6DED2] bg-[#FCFBF8] p-5 shadow-[0_12px_32px_rgba(23,21,18,0.03)] transition-colors hover:border-[#DFD2BC] sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#DFD0B1] bg-[#F5F0E6] text-[#9A7A48]">
                      <MessageCircle size={18} strokeWidth={1.6} />
                    </span>
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48]">
                        Fastest Response
                      </p>
                      <h3 className="font-serif text-xl font-normal leading-snug text-[#171512]">
                        WhatsApp Concierge
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    aria-label="Copy WhatsApp phone number"
                    className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#DDD4C6] bg-[#F8F6F1] px-3 text-xs font-medium text-[#514A40] transition-colors hover:border-[#B18B50] hover:text-[#171512]"
                  >
                    {copiedPhone ? (
                      <>
                        <Check size={13} className="text-[#4F774B]" />
                        <span className="text-[#4F774B]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-3.5 text-[15px] font-semibold tracking-normal text-[#171512] tabular-nums">
                  {WHATSAPP_DISPLAY}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#6E665B]">
                  Chat directly for scent guidance, order confirmations, and
                  delivery coordination.
                </p>

                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    "Hello Fay'sParfique! I'd like to inquire about a fragrance."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseEnter={() => setIsWaHovered(true)}
                  onMouseLeave={() => setIsWaHovered(false)}
                  onFocus={() => setIsWaHovered(true)}
                  onBlur={() => setIsWaHovered(false)}
                  style={{
                    backgroundColor: isWaHovered ? '#B18B50' : '#171512',
                    color: isWaHovered ? '#171512' : '#E8D5B2',
                  }}
                  className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.16em] transition-all duration-200"
                >
                  <MessageCircle size={15} className="shrink-0" />
                  <span
                    style={{ color: isWaHovered ? '#171512' : '#E8D5B2' }}
                    className="whitespace-nowrap"
                  >
                    Chat on WhatsApp
                  </span>
                  <ExternalLink size={13} className="shrink-0 opacity-80" />
                </a>
              </div>

              {/* Social Links Grid (Instagram & TikTok) */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between border border-[#E6DED2] bg-[#FCFBF8] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B18B50] hover:shadow-[0_12px_28px_rgba(23,21,18,0.05)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DED2] bg-[#F8F6F1] text-[#9A7A48] transition-colors group-hover:border-[#B18B50] group-hover:bg-[#171512] group-hover:text-[#E8D5B2]">
                        <InstagramIcon size={16} strokeWidth={1.6} />
                      </span>
                      <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                        Instagram
                      </span>
                    </div>

                    <h3 className="mt-3.5 font-serif text-lg font-normal leading-snug text-[#171512]">
                      @fays_parfique
                    </h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#6E665B]">
                      Bottle showcases, restock alerts, and curated scent edits.
                    </p>
                  </div>

                  <span className="mt-4 inline-block text-xs font-semibold tracking-wide text-[#171512] underline decoration-[#B18B50]/60 underline-offset-4 transition-colors group-hover:text-[#9A7A48]">
                    Visit Instagram →
                  </span>
                </a>

                <a
                  href={TIKTOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between border border-[#E6DED2] bg-[#FCFBF8] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B18B50] hover:shadow-[0_12px_28px_rgba(23,21,18,0.05)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DED2] bg-[#F8F6F1] text-[#9A7A48] transition-colors group-hover:border-[#B18B50] group-hover:bg-[#171512] group-hover:text-[#E8D5B2]">
                        <TikTokIcon size={16} strokeWidth={1.6} />
                      </span>
                      <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                        TikTok
                      </span>
                    </div>

                    <h3 className="mt-3.5 font-serif text-lg font-normal leading-snug text-[#171512]">
                      @fayscentique
                    </h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#6E665B]">
                      Scent breakdowns, wear notes, and unboxing moments.
                    </p>
                  </div>

                  <span className="mt-4 inline-block text-xs font-semibold tracking-wide text-[#171512] underline decoration-[#B18B50]/60 underline-offset-4 transition-colors group-hover:text-[#9A7A48]">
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
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#171512]">
                      Prompt Replies
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#6E665B]">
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
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#171512]">
                      Tailored Delivery
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#6E665B]">
                      Dispatch arrangements confirmed per location.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Message Form */}
            <div className="border border-[#E6DED2] bg-[#FCFBF8] p-5 shadow-[0_18px_45px_rgba(23,21,18,0.04)] sm:p-8">
              <div className="mb-4 flex items-center gap-3">
                <span className="h-px w-6 bg-[#B18B50]" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
                  Send a Note
                </p>
              </div>

              <h2 className="font-serif text-[1.75rem] font-normal leading-tight text-[#171512] sm:text-[2rem]">
                Start a Conversation
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#6E665B]">
                Select a topic and enter your note below. We format it cleanly
                for WhatsApp so you can send in one tap.
              </p>

              <form
                onSubmit={handleWhatsAppSubmit}
                noValidate
                className="mt-6 space-y-4"
              >
                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 border border-[#E2B8B0] bg-[#FDF4F2] px-3.5 py-2.5 text-xs leading-snug text-[#9C4A3B]"
                  >
                    <AlertCircle
                      size={15}
                      className="mt-0.5 shrink-0 text-[#9C4A3B]"
                    />
                    <span>{formError}</span>
                  </div>
                )}

                {submittedSummary && !formError && (
                  <div className="border border-[#C9DBC7] bg-[#F3F8F2] px-3.5 py-3 text-xs leading-relaxed text-[#3D5C39]">
                    <p className="font-semibold">
                      Ready on WhatsApp for {submittedSummary.name}
                    </p>
                    <p className="mt-0.5 text-xs opacity-90">
                      Topic: {submittedSummary.topic} · Prepared at{' '}
                      {submittedSummary.time}. If WhatsApp didn't open, tap
                      Send again or copy the note below.
                    </p>
                  </div>
                )}

                {/* Topic Pills */}
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#514A40]">
                    How Can We Help?
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {inquiryTopics.map((item) => {
                      const active = topic === item
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTopic(item)}
                          className={`min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs transition-all duration-150 ${
                            active
                              ? 'border-[#171512] bg-[#171512] font-medium text-[#E8D5B2] shadow-xs'
                              : 'border-[#DDD4C6] bg-[#F8F6F1] text-[#514A40] hover:border-[#B18B50] hover:text-[#171512]'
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
                      className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#514A40]"
                    >
                      Your Name <span className="text-[#9C4A3B]">*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      id="contact-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value)
                        if (formError) setFormError('')
                      }}
                      placeholder="e.g. Tolu Adeyemi"
                      className="mt-1.5 h-11 w-full border border-[#DDD4C6] bg-[#F8F6F1] px-3.5 text-sm text-[#171512] placeholder-[#9B9285] transition-colors focus:border-[#B18B50] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-handle"
                      className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#514A40]"
                    >
                      Phone or @Handle (Optional)
                    </label>
                    <input
                      id="contact-handle"
                      type="text"
                      value={phoneOrHandle}
                      onChange={(e) => setPhoneOrHandle(e.target.value)}
                      placeholder="e.g. 0802 000 0000"
                      className="mt-1.5 h-11 w-full border border-[#DDD4C6] bg-[#F8F6F1] px-3.5 text-sm text-[#171512] placeholder-[#9B9285] transition-colors focus:border-[#B18B50] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Message */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="contact-message"
                      className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#514A40]"
                    >
                      Message <span className="text-[#9C4A3B]">*</span>
                    </label>
                    <span className="text-xs text-[#7D7468] tabular-nums">
                      {message.length}/{MAX_MESSAGE_LENGTH}
                    </span>
                  </div>
                  <textarea
                    ref={messageInputRef}
                    id="contact-message"
                    rows={4}
                    maxLength={MAX_MESSAGE_LENGTH}
                    value={message}
                    onKeyDown={handleTextareaKeyDown}
                    onChange={(e) => {
                      setMessage(e.target.value)
                      if (formError) setFormError('')
                    }}
                    placeholder="Tell us the fragrance notes or occasion you have in mind, or ask about an order..."
                    className="mt-1.5 w-full resize-none border border-[#DDD4C6] bg-[#F8F6F1] p-3.5 text-sm leading-relaxed text-[#171512] placeholder-[#9B9285] transition-colors focus:border-[#B18B50] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Live WhatsApp Message Preview */}
                <div className="border border-[#E6DED2] bg-[#F4F0E8]/80 p-3.5">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#7D715E]">
                      WhatsApp Preview
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyFormattedMessage}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#514A40] transition-colors hover:text-[#171512]"
                    >
                      {copiedMessage ? (
                        <>
                          <Check size={12} className="text-[#4F774B]" />
                          <span className="text-[#4F774B]">Copied note</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          <span>Copy note</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#5A5247]">
                    {formattedMessage}
                  </pre>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="mt-2 flex min-h-[52px] w-full items-center justify-center gap-2.5 bg-[#171512] px-6 text-xs font-semibold uppercase tracking-[0.16em] text-[#E8D5B2] shadow-[0_10px_24px_rgba(23,21,18,0.12)] transition-all duration-200 hover:bg-[#B18B50] hover:text-[#171512]"
                >
                  <Send size={15} />
                  <span>Send via WhatsApp</span>
                </button>

                <p className="text-center text-xs text-[#7D7468]">
                  Tip: Press Ctrl+Enter (or Cmd+Enter) to open WhatsApp quickly.
                </p>
              </form>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}