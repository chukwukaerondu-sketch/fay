import { useState, useMemo, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Heart,
  ShoppingBag,
  Minus,
  Plus,
  ArrowLeft,
  ArrowRight,
  Truck,
  ShieldCheck,
  MessageCircle,
  Check,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Share2,
  ZoomIn,
  ZoomOut,
  Clock,
  Wind,
  AlertCircle,
  X,
  RotateCcw,
} from 'lucide-react'
import { toast } from 'sonner'

import ProductCard from '../components/Productcard'
import useCartStore from '../store/cartstore'
import useWishlistStore from '../store/wishliststore'
import { trackEvent, attributeOrder } from '../utils/analytics'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'
const WHATSAPP_NUMBER = '2347012387409'
const REQUEST_TIMEOUT_MS = 30000
const MAX_QUANTITY = 99

const formatPrice = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)

// Analytics must never break the page or make a saved order look like a failure.
const safely = (fn) => {
  try {
    fn()
  } catch (error) {
    console.warn('Analytics error', error)
  }
}
const track = (name, data) => safely(() => trackEvent(name, data))

const whatsappLink = (text) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`

// Kept for this browser tab so the customer can reopen WhatsApp after coming back.
const orderKey = (productId) => `fay:product-order:${productId}`

const readSavedOrder = (productId) => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(orderKey(productId)))
    return saved?.url?.startsWith('https://wa.me/') ? saved : null
  } catch {
    return null
  }
}

const writeSavedOrder = (productId, order) => {
  try {
    if (order) {
      sessionStorage.setItem(orderKey(productId), JSON.stringify(order))
    } else {
      sessionStorage.removeItem(orderKey(productId))
    }
  } catch {
    // Storage can be unavailable (private mode); the on-screen link still works.
  }
}

const toList = (value) => (Array.isArray(value) ? value.filter(Boolean) : [])

const normalizeProduct = (item) => ({
  ...item,
  price: Number(item.price) || 0,
  oldPrice: Number(item.oldPrice) || 0,
  rating: Number(item.rating) || 0,
  reviewCount: Number(item.reviewCount) || 0,
  images: toList(item.images),
  notes: toList(item.notes),
  topNotes: toList(item.topNotes),
  heartNotes: toList(item.heartNotes),
  baseNotes: toList(item.baseNotes),
  variants: toList(item.variants),
})

const validateDetails = ({ name, phone, address }) => {
  const errors = {}
  const digits = phone.replace(/\D/g, '')

  if (name.trim().length < 2) errors.name = 'Enter your full name.'
  if (
    !/^\+?[\d\s()-]+$/.test(phone.trim()) ||
    digits.length < 10 ||
    digits.length > 15
  ) {
    errors.phone = 'Enter a valid phone number, e.g. 0801 234 5678.'
  }
  if (address.trim().length < 8) {
    errors.address = 'Enter your street address and city or state.'
  }

  return errors
}

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1 text-[11px] text-[#9C4A3B]">
      {message}
    </p>
  )
}

function StatusScreen({ children }) {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#F8F6F1] px-5">
      {children}
    </main>
  )
}

export default function ProductDetails() {
  const { id } = useParams()

  const [catalog, setCatalog] = useState([])
  const [status, setStatus] = useState('loading')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    const loadCatalog = async () => {
      setStatus('loading')
      try {
        const res = await fetch(`${API_BASE}/products`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        const json = await res.json()
        if (
          !res.ok ||
          !json?.success ||
          !Array.isArray(json.data?.products)
        ) {
          throw new Error('Could not load products')
        }
        if (!active) return
        setCatalog(json.data.products.filter(Boolean).map(normalizeProduct))
        setStatus('ready')
      } catch {
        if (active) setStatus('error')
      } finally {
        clearTimeout(timeout)
      }
    }

    loadCatalog()
    return () => {
      active = false
      clearTimeout(timeout)
      controller.abort()
    }
  }, [reloadKey])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  const product = useMemo(
    () => catalog.find((item) => String(item.id) === String(id)),
    [catalog, id]
  )

  if (status === 'loading') {
    return (
      <StatusScreen>
        <p
          role="status"
          className="animate-pulse text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8A8174]"
        >
          Loading fragrance details...
        </p>
      </StatusScreen>
    )
  }

  if (status === 'error') {
    return (
      <StatusScreen>
        <div
          role="alert"
          className="max-w-md border border-[#E6DED2] bg-[#FCFBF8] px-8 py-12 text-center"
        >
          <AlertCircle
            size={28}
            strokeWidth={1.5}
            className="mx-auto mb-4 text-[#B18B50]"
          />
          <h1 className="font-serif text-2xl font-normal text-[#171512]">
            We couldn’t load this fragrance
          </h1>
          <p className="mt-3 text-[13px] leading-relaxed text-[#756C60]">
            Please check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-7 inline-flex items-center gap-2.5 bg-[#171512] px-7 py-3.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2]"
          >
            <RotateCcw size={14} />
            Try Again
          </button>
        </div>
      </StatusScreen>
    )
  }

  if (!product) {
    return (
      <StatusScreen>
        <div className="max-w-md border border-[#E6DED2] bg-[#FCFBF8] px-8 py-12 text-center shadow-[0_20px_50px_rgba(23,21,18,0.04)]">
          <Sparkles
            size={28}
            strokeWidth={1.5}
            className="mx-auto mb-4 text-[#B18B50]"
          />

          <p className="text-[9px] uppercase tracking-[0.28em] text-[#A18454]">
            Fay'sParfique Archive
          </p>

          <h1 className="mt-2 font-serif text-3xl font-normal text-[#171512]">
            Fragrance not found
          </h1>

          <p className="mt-3 text-[13px] leading-relaxed text-[#756C60]">
            This fragrance may be seasonal or no longer in our current collection.
          </p>

          <Link
            to="/shop"
            className="mt-7 inline-flex items-center gap-2.5 bg-[#171512] px-7 py-3.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2] transition-colors duration-300 hover:bg-[#B18B50] hover:text-[#171512]"
          >
            <ArrowLeft size={14} />
            Explore Collection
          </Link>
        </div>
      </StatusScreen>
    )
  }

  // The key gives each product fresh size, quantity, gallery and form state.
  return <ProductView key={product.id} product={product} catalog={catalog} />
}

function ProductView({ product, catalog }) {
  const addToCart = useCartStore((state) => state.addToCart)
  const wishlistItems = useWishlistStore((state) => state.items)
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist)
  const prefersReducedMotion = useReducedMotion()

  const wishlistIds = useMemo(
    () => wishlistItems.map((item) => item.id),
    [wishlistItems]
  )

  const trackedViewRef = useRef(false)

  useEffect(() => {
    if (trackedViewRef.current) return
    trackedViewRef.current = true

    track('product_viewed', {
      product_id: String(product.id),
      product_name: product.name,
      category: product.category || '',
      price: product.price,
      currency: 'NGN',
    })
  }, [product])

  const variants = useMemo(() => {
    if (product.variants.length > 0) return product.variants

    return [
      {
        id: 'default',
        label: product.size || 'Standard Bottle',
        price: product.price,
        oldPrice: product.oldPrice,
        inStock: product.inStock !== false,
      },
    ]
  }, [product])

  // Start on the first size that can actually be bought.
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(() =>
    Math.max(
      0,
      variants.findIndex((variant) => variant.inStock !== false)
    )
  )
  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const [isZoomed, setIsZoomed] = useState(false)
  const [added, setAdded] = useState(false)
  const [copied, setCopied] = useState(false)
  const [openAccordion, setOpenAccordion] = useState('story')
  const [savedOrder, setSavedOrder] = useState(() => readSavedOrder(product.id))
  const [orderUncertain, setOrderUncertain] = useState(false)

  // WhatsApp checkout modal state (matches Cart flow)
  const [modalOpen, setModalOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [orderNote, setOrderNote] = useState('')
  const [formError, setFormError] = useState('')
  const [touchedFields, setTouchedFields] = useState({})
  const [checkoutLoading, setCheckoutLoading] = useState(false)

  const nameInputRef = useRef(null)
  const phoneInputRef = useRef(null)
  const addressInputRef = useRef(null)
  const dialogRef = useRef(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(false), 1800)
    return () => clearTimeout(timer)
  }, [added])

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(timer)
  }, [copied])

  // Modal: lock page scroll, focus the first field, restore focus on close.
  useEffect(() => {
    if (!modalOpen) return

    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    nameInputRef.current?.focus({ preventScroll: true })

    return () => {
      document.body.style.overflow = previousOverflow
      previousFocus?.focus?.({ preventScroll: true })
    }
  }, [modalOpen])

  // Modal: close on Escape and keep Tab focus inside the dialog.
  useEffect(() => {
    if (!modalOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (!submittingRef.current) setModalOpen(false)
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return

      const focusable = dialogRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled])'
      )
      if (!focusable.length) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const inside = dialogRef.current.contains(document.activeElement)

      if (event.shiftKey && (!inside || document.activeElement === first)) {
        event.preventDefault()
        last.focus()
      } else if (
        !event.shiftKey &&
        (!inside || document.activeElement === last)
      ) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [modalOpen])

  const activeVariant = variants[selectedVariantIdx] || variants[0]

  const unitPrice = Number(activeVariant?.price) || product.price
  // A variant only shows a discount from its own old price.
  const comparePrice = Number(activeVariant?.oldPrice) || 0
  const sizeLabel = activeVariant?.label || product.size || 'Standard'

  // A missing price must never become a free order.
  const inStock =
    unitPrice > 0 &&
    product.inStock !== false &&
    activeVariant?.inStock !== false

  const images = useMemo(
    () =>
      product.images.length
        ? product.images
        : [product.image].filter(Boolean),
    [product]
  )

  const isWishlisted = wishlistItems.some(
    (item) => String(item.id) === String(product.id)
  )

  const handleToggleWishlist = (targetProduct = product) => {
    if (!targetProduct) return

    const alreadySaved = wishlistItems.some(
      (item) => String(item.id) === String(targetProduct.id)
    )

    toggleWishlist(targetProduct)

    track(
      alreadySaved ? 'wishlist_removed' : 'wishlist_added',
      {
        product_id: String(targetProduct.id),
        product_name: targetProduct.name,
      }
    )

    if (alreadySaved) {
      toast.info(`${targetProduct.name} removed from wishlist.`)
    } else {
      toast.success(`${targetProduct.name} saved to wishlist.`)
    }
  }

  const relatedProducts = useMemo(
    () =>
      catalog
        .filter(
          (item) =>
            String(item.id) !== String(product.id) &&
            ((product.scentFamily &&
              item.scentFamily === product.scentFamily) ||
              (product.category && item.category === product.category))
        )
        .slice(0, 4),
    [catalog, product]
  )

  const hasPyramidNotes = Boolean(
    product.topNotes.length ||
      product.heartNotes.length ||
      product.baseNotes.length
  )

  const handlePrevImage = () => {
    setIsZoomed(false)
    setActiveImage((prev) => (prev === 0 ? images.length - 1 : prev - 1))
  }

  const handleNextImage = () => {
    setIsZoomed(false)
    setActiveImage((prev) => (prev === images.length - 1 ? 0 : prev + 1))
  }

  const handleAddToCart = () => {
    if (!inStock || added) return

    addToCart(
      {
        ...product,
        price: unitPrice,
        size: sizeLabel,
        selectedSize: sizeLabel,
        variantId: activeVariant?.id || 'default',
      },
      quantity
    )

    setAdded(true)
    toast.success(`${product.name} added to shopping bag.`)

    track('add_to_cart', {
      product_id: String(product.id),
      product_name: product.name,
      quantity,
      price: unitPrice,
      value: unitPrice * quantity,
      currency: 'NGN',
      variant: sizeLabel,
    })
  }

  const changeQuantity = (step) => {
    const next = Math.min(MAX_QUANTITY, Math.max(1, quantity + step))
    if (next === quantity) return

    setQuantity(next)
    track('product_quantity_changed', {
      product_id: String(product.id),
      quantity: next,
    })
  }

  const openWhatsAppModal = () => {
    if (!inStock || checkoutLoading) return

    track('checkout_started', {
      checkout_type: 'whatsapp',
      product_id: String(product.id),
      product_name: product.name,
      quantity,
      value: unitPrice * quantity,
      currency: 'NGN',
    })

    setFormError('')
    setOrderUncertain(false)
    setModalOpen(true)
  }

  const markTouched = (field) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }))
  }

  const fieldErrors = validateDetails({
    name: customerName,
    phone: customerPhone,
    address: deliveryAddress,
  })

  const handleConfirmWhatsAppOrder = async (e) => {
    e.preventDefault()
    // A ref blocks a double submit before React has re-rendered.
    if (!inStock || submittingRef.current) return

    if (Object.keys(fieldErrors).length) {
      track('checkout_validation_failed', {
        checkout_type: 'whatsapp',
        product_id: String(product.id),
        reason: 'invalid_required_fields',
      })

      setTouchedFields({ name: true, phone: true, address: true })

      if (fieldErrors.name) nameInputRef.current?.focus()
      else if (fieldErrors.phone) phoneInputRef.current?.focus()
      else addressInputRef.current?.focus()
      return
    }

    const trimmedName = customerName.trim()
    const trimmedPhone = customerPhone.trim()
    const trimmedAddress = deliveryAddress.trim()
    const trimmedNote = orderNote.trim()
    const lineTotal = unitPrice * quantity

    submittingRef.current = true
    setFormError('')
    setOrderUncertain(false)
    setCheckoutLoading(true)

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    try {
      const orderPayload = {
        customerName: trimmedName,
        phone: trimmedPhone,
        address: trimmedAddress,
        note: trimmedNote,
        items: [
          {
            productId: product.id,
            variantId: activeVariant?.id || null,
            size: sizeLabel,
            name: product.name,
            quantity,
            price: unitPrice,
          },
        ],
      }

      let res
      let data
      try {
        res = await fetch(`${API_BASE}/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderPayload),
          signal: controller.signal,
        })
        data = await res.json().catch(() => null)
      } catch (error) {
        // The request may have reached the server before the connection failed.
        error.uncertain = true
        throw error
      }

      if (!res.ok || !data || data.success === false) {
        const error = new Error(
          data?.message ||
            data?.data?.message ||
            'We couldn’t create your order. Please try again.'
        )
        // A server error or unreadable reply doesn't prove nothing was saved.
        if (res.status >= 500 || (res.ok && !data)) error.uncertain = true
        throw error
      }

      const createdOrder = data.data?.order
      const orderRef = createdOrder?.number || createdOrder?.id || ''

      const message = [
        "Hello Fay'sParfique! I'd like to place an order.",
        ...(orderRef ? [`Order Reference: #${orderRef}`] : []),
        '',
        'CUSTOMER DETAILS',
        '--------------------------------',
        `Name: ${trimmedName}`,
        `Phone: ${trimmedPhone}`,
        `Delivery Address: ${trimmedAddress}`,
        ...(trimmedNote ? [`Gift / Extra Note: ${trimmedNote}`] : []),
        '',
        'MY ORDER',
        '--------------------------------',
        `1. ${product.name}\n   Size: ${sizeLabel}\n   Quantity: ${quantity}\n   Unit Price: ${formatPrice(unitPrice)}\n   Subtotal: ${formatPrice(lineTotal)}`,
        '',
        '--------------------------------',
        `Total Items: ${quantity}`,
        `Estimated Total: ${formatPrice(lineTotal)}`,
        '',
        'Please confirm product availability and delivery fees.',
        'Thank you!',
      ].join('\n')

      const order = {
        ref: orderRef,
        summary: `${product.name} (${sizeLabel}) × ${quantity}`,
        url: whatsappLink(message),
      }

      writeSavedOrder(product.id, order)
      setSavedOrder(order)
      setOrderNote('')
      setModalOpen(false)
      toast.success(
        orderRef
          ? `Order #${orderRef} created. Opening WhatsApp...`
          : 'Order created. Opening WhatsApp...'
      )

      if (createdOrder?.id) {
        safely(() => attributeOrder(createdOrder.id))
      }
      track('whatsapp_redirected', {
        checkout_type: 'whatsapp',
        product_id: String(product.id),
        order_id: String(createdOrder?.id || ''),
      })

      // Same-tab navigation: popup blockers stop new tabs opened after a request.
      window.location.assign(order.url)
    } catch (error) {
      const msg = error.uncertain
        ? 'We couldn’t confirm your order. Please check with us on WhatsApp before trying again, so it isn’t placed twice.'
        : error.message
      setOrderUncertain(Boolean(error.uncertain))
      setFormError(msg)
      toast.error(msg)

      track('order_creation_failed', {
        checkout_type: 'whatsapp',
        product_id: String(product.id),
      })
    } finally {
      clearTimeout(timeout)
      submittingRef.current = false
      setCheckoutLoading(false)
    }
  }

  const dismissSavedOrder = () => {
    writeSavedOrder(product.id, null)
    setSavedOrder(null)
  }

  const handleShare = async () => {
    const shareUrl = window.location.href

    try {
      if (navigator.share) {
        await navigator.share({
          title: `${product.name} | Fay'sParfique`,
          text:
            product.description ||
            `Discover ${product.name} at Fay'sParfique`,
          url: shareUrl,
        })

        track('product_shared', {
          product_id: String(product.id),
          method: 'native_share',
        })

        return
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error?.name === 'AbortError') return
    }

    try {
      await navigator.clipboard.writeText(shareUrl)

      track('product_shared', {
        product_id: String(product.id),
        method: 'clipboard',
      })

      setCopied(true)
    } catch {
      toast.error('Couldn’t copy the link. Copy it from the address bar.')
    }
  }

  const toggleAccordion = (key) => {
    setOpenAccordion((prev) => (prev === key ? null : key))
  }

  const isNameInvalid = Boolean(touchedFields.name && fieldErrors.name)
  const isPhoneInvalid = Boolean(touchedFields.phone && fieldErrors.phone)
  const isAddressInvalid = Boolean(
    touchedFields.address && fieldErrors.address
  )

  const collectionLabel =
    product.category === 'men'
      ? 'For Him'
      : product.category === 'women'
        ? 'For Her'
        : product.category === 'unisex'
          ? 'Unisex'
          : product.category || 'Fine Fragrance'

  const discountPct =
    comparePrice > unitPrice
      ? Math.round(((comparePrice - unitPrice) / comparePrice) * 100)
      : 0

  return (
    <>
      <Helmet>
        <title>{`${product.name} | Fay'sParfique`}</title>
        <meta property="og:title" content={product.name} />
        <meta property="og:type" content="product" />
        {images[0] && <meta property="og:image" content={images[0]} />}
        <meta
          name="description"
          content={
            product.description ||
            `Discover ${product.name} at Fay'sParfique — curated fine fragrance.`
          }
        />
      </Helmet>

      <main className="min-h-screen bg-[#F8F6F1] pb-24 text-[#171512] lg:pb-0">
        {/* Breadcrumb & Quick Actions */}
        <div className="border-b border-[#ECE5D9]/80 bg-[#F8F6F1]/90 backdrop-blur-sm">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-14">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[#8A8174]"
            >
              <Link to="/" className="transition-colors hover:text-[#171512]">
                Home
              </Link>

              <ChevronRight size={12} className="text-[#C2B6A3]" />

              <Link to="/shop" className="transition-colors hover:text-[#171512]">
                Shop
              </Link>

              {product.scentFamily && (
                <>
                  <ChevronRight
                    size={12}
                    className="hidden text-[#C2B6A3] sm:block"
                  />

                  <Link
                    to={`/shop?search=${encodeURIComponent(product.scentFamily)}`}
                    className="hidden transition-colors hover:text-[#171512] sm:inline"
                  >
                    {product.scentFamily}
                  </Link>
                </>
              )}

              <ChevronRight size={12} className="text-[#C2B6A3]" />

              <span className="max-w-[170px] truncate font-medium text-[#A18454] sm:max-w-xs">
                {product.name}
              </span>
            </nav>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-[#756C60] transition-colors hover:text-[#171512]"
              aria-label="Share fragrance"
            >
              {copied ? (
                <>
                  <Check size={13} className="text-[#668B62]" />
                  <span className="text-[#668B62]">Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 size={13} strokeWidth={1.6} />
                  <span className="hidden sm:inline">Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Main Product Overview */}
        <section className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-5 pb-16 pt-7 sm:px-8 sm:pt-10 lg:grid-cols-12 lg:gap-14 lg:px-14 lg:pb-24">
          {/* Product Gallery */}
          <div className="min-w-0 lg:col-span-7">
            <div className="flex flex-col-reverse gap-4 sm:flex-row">
              {images.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1 sm:w-20 sm:shrink-0 sm:flex-col sm:overflow-visible sm:pb-0">
                  {images.map((image, index) => {
                    const active = activeImage === index

                    return (
                      <button
                        key={`${image}-${index}`}
                        type="button"
                        onClick={() => {
                          setIsZoomed(false)
                          setActiveImage(index)
                        }}
                        aria-current={active ? 'true' : undefined}
                        aria-label={`View image ${index + 1} of ${product.name}`}
                        className={`group relative aspect-[4/5] w-16 shrink-0 overflow-hidden border transition-all duration-200 sm:w-full ${
                          active
                            ? 'border-[#A18454] ring-1 ring-[#A18454]/40'
                            : 'border-[#E6DED2] opacity-65 hover:border-[#C5A46D] hover:opacity-100'
                        }`}
                      >
                        <img
                          src={image}
                          alt={`${product.name} thumbnail ${index + 1}`}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Hero Image */}
              <div className="relative flex-1">
                <div
                  onClick={() => setIsZoomed((z) => !z)}
                  className={`relative aspect-[4/5] w-full overflow-hidden border border-[#EAE3D7] bg-[#EFECE6] shadow-[0_18px_45px_rgba(23,21,18,0.05)] ${
                    isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                  }`}
                >
                  {images.length > 0 ? (
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={images[activeImage]}
                        src={images[activeImage]}
                        alt={product.name}
                        initial={
                          prefersReducedMotion
                            ? false
                            : { opacity: 0.35, scale: 1.02 }
                        }
                        animate={{
                          opacity: 1,
                          scale: isZoomed ? 1.55 : 1,
                        }}
                        exit={{ opacity: 0.35 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.35,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="h-full w-full select-none object-cover"
                      />
                    </AnimatePresence>
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <ShoppingBag size={40} className="text-[#B18B50]" />
                    </div>
                  )}

                  {/* Badges */}
                  <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-2">
                    {product.isNew && (
                      <span className="bg-[#171512]/90 px-3 py-1.5 text-[9px] font-medium uppercase tracking-[0.22em] text-[#E8D5B2] backdrop-blur-xs">
                        New Arrival
                      </span>
                    )}

                    {!inStock && (
                      <span className="bg-[#FCFBF8]/95 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#9C4A3B]">
                        Sold Out
                      </span>
                    )}
                  </div>

                  {/* Image Controls */}
                  <div
                    className="absolute right-4 top-4 flex flex-col gap-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleWishlist(product)}
                      aria-label={
                        isWishlisted
                          ? 'Remove from wishlist'
                          : 'Add to wishlist'
                      }
                      className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-200 ${
                        isWishlisted
                          ? 'border-[#B18B50] bg-[#171512] text-[#E8D5B2]'
                          : 'border-[#E6DED2] bg-[#FCFBF8]/95 text-[#171512] hover:border-[#B18B50] hover:bg-[#B18B50] hover:text-[#171512]'
                      }`}
                    >
                      <Heart
                        size={17}
                        strokeWidth={1.6}
                        fill={isWishlisted ? 'currentColor' : 'none'}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsZoomed((z) => !z)}
                      aria-label={isZoomed ? 'Zoom out image' : 'Zoom in image'}
                      className="hidden h-10 w-10 items-center justify-center rounded-full border border-[#E6DED2] bg-[#FCFBF8]/95 text-[#514A40] transition-colors hover:border-[#B18B50] hover:text-[#171512] sm:flex"
                    >
                      {isZoomed ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
                    </button>
                  </div>

                  {/* Gallery Navigation */}
                  {images.length > 1 && (
                    <div
                      className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 items-center justify-between"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={handlePrevImage}
                        aria-label="Previous image"
                        className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DED2]/80 bg-[#FCFBF8]/85 text-[#171512] opacity-80 backdrop-blur-xs transition hover:bg-[#FCFBF8] hover:opacity-100"
                      >
                        <ArrowLeft size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={handleNextImage}
                        aria-label="Next image"
                        className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DED2]/80 bg-[#FCFBF8]/85 text-[#171512] opacity-80 backdrop-blur-xs transition hover:bg-[#FCFBF8] hover:opacity-100"
                      >
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between text-[10px] tracking-[0.14em] text-[#8A8174]">
                  <span>
                    {images.length > 0 &&
                      (isZoomed
                        ? 'Click image to reset zoom'
                        : 'Click image to inspect bottle detail')}
                  </span>

                  {images.length > 1 && (
                    <span className="tabular-nums">
                      {String(activeImage + 1).padStart(2, '0')} /{' '}
                      {String(images.length).padStart(2, '0')}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Purchase Panel */}
          <div className="flex flex-col lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
            <div className="mb-3 flex items-center gap-3">
              <span className="h-px w-7 bg-[#B18B50]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#A18454]">
                {product.scentFamily || 'Fine Fragrance'}
              </span>
            </div>

            <h1 className="font-serif text-[36px] font-normal leading-[1.08] tracking-[-0.02em] text-[#171512] sm:text-[44px] lg:text-[48px]">
              {product.name}
            </h1>

            {product.brand && (
              <p className="mt-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#81796E]">
                {product.brand}
              </p>
            )}

            {/* Rating and Availability */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              {product.rating > 0 ? (
                <div className="flex items-center gap-2 text-[11px] text-[#756C60]">
                  <span
                    role="img"
                    className="relative inline-block tracking-[0.12em] text-[#DDD4C6]"
                    aria-label={`Rated ${product.rating} out of 5`}
                  >
                    ★★★★★
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-[#B18B50]"
                      style={{
                        width: `${Math.min(100, (product.rating / 5) * 100)}%`,
                      }}
                    >
                      ★★★★★
                    </span>
                  </span>
                  <span className="font-medium text-[#171512]">
                    {product.rating}
                  </span>
                  {product.reviewCount > 0 && (
                    <span className="text-[#8A8174]">
                      ({product.reviewCount}{' '}
                      {product.reviewCount === 1 ? 'review' : 'reviews'})
                    </span>
                  )}
                </div>
              ) : (
                <span />
              )}

              <div className="inline-flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    inStock ? 'bg-[#5E825A]' : 'bg-[#B56D60]'
                  }`}
                />
                <span className="text-[11px] font-medium text-[#6F665B]">
                  {inStock ? 'In Stock & Ready' : 'Currently Unavailable'}
                </span>
              </div>
            </div>

            {/* Price */}
            <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-[#E6DED2] py-5">
              <span className="font-serif text-[30px] font-normal tracking-tight text-[#171512] tabular-nums">
                {formatPrice(unitPrice)}
              </span>

              {comparePrice > unitPrice && (
                <>
                  <span className="text-sm text-[#A49D93] line-through tabular-nums">
                    {formatPrice(comparePrice)}
                  </span>

                  <span className="border border-[#DFD2BC] bg-[#F3ECE0] px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#8C6A32]">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-5 text-[13.5px] leading-[1.9] text-[#655D52]">
              {product.description ||
                `Discover ${product.name}, a signature composition crafted for effortless presence and lasting character.`}
            </p>

            {/* Variant Selector */}
            {variants.length > 1 && (
              <div className="mt-6">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#514A40]">
                    Select Size
                  </span>
                  <span className="text-[11px] text-[#81796E]">
                    {activeVariant?.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {variants.map((variant, idx) => {
                    const selected = idx === selectedVariantIdx
                    const variantAvailable = variant.inStock !== false

                    return (
                      <button
                        key={variant.id || variant.label}
                        type="button"
                        disabled={!variantAvailable}
                        aria-pressed={selected}
                        onClick={() => {
                          setSelectedVariantIdx(idx)
                          setQuantity(1)
                          setAdded(false)

                          track('product_variant_selected', {
                            product_id: String(product.id),
                            variant_id: String(variant.id || 'default'),
                            variant_label: variant.label,
                            price: Number(variant.price) || 0,
                          })
                        }}
                        className={`flex flex-col items-start border px-3.5 py-2.5 text-left transition-all ${
                          selected
                            ? 'border-[#171512] bg-[#171512] text-[#F8F6F1]'
                            : 'border-[#DDD4C6] bg-[#FCFBF8] text-[#171512] hover:border-[#B18B50]'
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        <span className="text-[11px] font-semibold tracking-wide">
                          {variant.label}
                        </span>
                        <span
                          className={`mt-0.5 text-[10px] tabular-nums ${
                            selected ? 'text-[#E8D5B2]' : 'text-[#81796E]'
                          }`}
                        >
                          {formatPrice(Number(variant.price) || product.price)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Quantity and Subtotal */}
            <div className="mt-6">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#514A40]">
                  Quantity
                </span>
                <span className="text-[11px] text-[#81796E] tabular-nums">
                  Subtotal:{' '}
                  <strong className="font-semibold text-[#171512]">
                    {formatPrice(unitPrice * quantity)}
                  </strong>
                </span>
              </div>

              <div className="inline-flex h-12 items-center border border-[#DDD4C6] bg-[#FCFBF8]">
                <button
                  type="button"
                  onClick={() => changeQuantity(-1)}
                  disabled={quantity <= 1 || !inStock}
                  aria-label="Decrease quantity"
                  className="flex h-full w-12 items-center justify-center text-[#514A40] transition-colors hover:bg-[#F0ECE3] hover:text-[#171512] disabled:opacity-30"
                >
                  <Minus size={14} />
                </button>

                <span className="min-w-10 text-center text-[13px] font-medium tabular-nums">
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() => changeQuantity(1)}
                  disabled={!inStock || quantity >= MAX_QUANTITY}
                  aria-label="Increase quantity"
                  className="flex h-full w-12 items-center justify-center text-[#514A40] transition-colors hover:bg-[#F0ECE3] hover:text-[#171512] disabled:opacity-30"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* Purchase Buttons */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!inStock}
                className="flex min-h-[54px] items-center justify-center gap-2.5 bg-[#171512] px-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2] shadow-[0_10px_24px_rgba(23,21,18,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B18B50] hover:text-[#171512] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {added ? (
                  <>
                    <Check size={16} strokeWidth={2} />
                    Added to Bag
                  </>
                ) : (
                  <>
                    <ShoppingBag size={16} strokeWidth={1.6} />
                    Add to Bag
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={openWhatsAppModal}
                disabled={!inStock || checkoutLoading}
                className="flex min-h-[54px] items-center justify-center gap-2.5 border border-[#B18B50] bg-[#FCFBF8] px-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#171512] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B18B50] hover:text-[#171512] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <MessageCircle size={16} strokeWidth={1.6} />
                Order via WhatsApp
              </button>
            </div>

            {savedOrder && (
              <div
                role="status"
                className="mt-3 border border-[#B18B50] bg-[#F4EFE4] p-4 text-[12px] leading-relaxed text-[#514A40]"
              >
                <p className="font-semibold text-[#171512]">
                  Order {savedOrder.ref ? `#${savedOrder.ref} ` : ''}saved
                </p>
                <p className="mt-1">
                  {savedOrder.summary}. Send the WhatsApp message so we can
                  confirm availability and delivery.
                </p>
                <div className="mt-2 flex gap-5 text-[10px] font-semibold uppercase tracking-[0.16em]">
                  <a href={savedOrder.url} className="underline">
                    Open WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={dismissSavedOrder}
                    className="uppercase"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Wishlist Toggle Button */}
            <button
              type="button"
              onClick={() => handleToggleWishlist(product)}
              className={`mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 border px-5 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                isWishlisted
                  ? 'border-[#B18B50] bg-[#F4EFE4] text-[#171512]'
                  : 'border-[#DDD4C6] bg-[#FCFBF8] text-[#514A40] hover:border-[#B18B50] hover:text-[#171512]'
              }`}
            >
              <Heart
                size={15}
                strokeWidth={1.7}
                fill={isWishlisted ? 'currentColor' : 'none'}
                className={isWishlisted ? 'text-[#B18B50]' : ''}
              />
              <span>
                {isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </span>
            </button>

            {/* Specifications */}
            <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#E6DED2] pt-6">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#A18454]">
                  Collection
                </p>
                <p className="mt-1 text-[12px] font-medium text-[#171512]">
                  {collectionLabel}
                </p>
              </div>

              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#A18454]">
                  Scent Family
                </p>
                <p className="mt-1 text-[12px] font-medium text-[#171512]">
                  {product.scentFamily || 'Signature'}
                </p>
              </div>

              {product.concentration && (
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#A18454]">
                    Concentration
                  </p>
                  <p className="mt-1 text-[12px] font-medium text-[#171512]">
                    {product.concentration}
                  </p>
                </div>
              )}

              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#A18454]">
                  Bottle Size
                </p>
                <p className="mt-1 text-[12px] font-medium text-[#171512]">
                  {activeVariant?.label || product.size || 'Standard'}
                </p>
              </div>
            </div>

            {/* Fragrance Notes */}
            {(hasPyramidNotes || product.notes.length > 0) && (
              <div className="mt-7 border-t border-[#E6DED2] pt-6">
                <div className="mb-3.5 flex items-center gap-2">
                  <Wind size={14} className="text-[#B18B50]" />
                  <h2 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#171512]">
                    Olfactory Notes
                  </h2>
                </div>

                {hasPyramidNotes ? (
                  <div className="space-y-3 border border-[#E6DED2] bg-[#FCFBF8] p-4">
                    {product.topNotes?.length > 0 && (
                      <div>
                        <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#A18454]">
                          Top Notes
                        </span>
                        <p className="mt-1 text-[12px] text-[#514A40]">
                          {product.topNotes.join(' · ')}
                        </p>
                      </div>
                    )}

                    {product.heartNotes?.length > 0 && (
                      <div className="border-t border-[#EFE9DF] pt-2.5">
                        <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#A18454]">
                          Heart Notes
                        </span>
                        <p className="mt-1 text-[12px] text-[#514A40]">
                          {product.heartNotes.join(' · ')}
                        </p>
                      </div>
                    )}

                    {product.baseNotes?.length > 0 && (
                      <div className="border-t border-[#EFE9DF] pt-2.5">
                        <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#A18454]">
                          Base Notes
                        </span>
                        <p className="mt-1 text-[12px] text-[#514A40]">
                          {product.baseNotes.join(' · ')}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {product.notes.map((note) => (
                      <span
                        key={note}
                        className="border border-[#DDD4C6] bg-[#FCFBF8] px-3.5 py-1.5 text-[11px] tracking-wide text-[#514A40]"
                      >
                        {note}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Accordions */}
            <div className="mt-7 divide-y divide-[#E6DED2] border-y border-[#E6DED2]">
              <div>
                <button
                  type="button"
                  onClick={() => toggleAccordion('story')}
                  aria-expanded={openAccordion === 'story'}
                  className="flex w-full items-center justify-between py-4 text-left text-[10px] font-semibold uppercase tracking-[0.2em] text-[#171512]"
                >
                  <span>The Scent Profile</span>
                  <ChevronDown
                    size={15}
                    className={`text-[#A18454] transition-transform duration-200 ${
                      openAccordion === 'story' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {openAccordion === 'story' && (
                  <p className="pb-4 text-[12.5px] leading-[1.85] text-[#6F665B]">
                    Designed to unfold gracefully from first spray through dry-down,{' '}
                    {product.name} balances radiance with depth for day-to-evening wear.
                  </p>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => toggleAccordion('wear')}
                  aria-expanded={openAccordion === 'wear'}
                  className="flex w-full items-center justify-between py-4 text-left text-[10px] font-semibold uppercase tracking-[0.2em] text-[#171512]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Clock size={13} className="text-[#B18B50]" />
                    Application & Storage
                  </span>
                  <ChevronDown
                    size={15}
                    className={`text-[#A18454] transition-transform duration-200 ${
                      openAccordion === 'wear' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {openAccordion === 'wear' && (
                  <p className="pb-4 text-[12.5px] leading-[1.85] text-[#6F665B]">
                    Mist onto pulse points (wrists, neck, behind the ears) without
                    rubbing. Store away from direct sunlight and high heat to preserve
                    scent integrity.
                  </p>
                )}
              </div>
            </div>

            {/* Trust Badges */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3 border border-[#EAE3D7] bg-[#FCFBF8] p-3.5">
                <Truck
                  size={18}
                  strokeWidth={1.5}
                  className="mt-0.5 shrink-0 text-[#A18454]"
                />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#171512]">
                    Swift Dispatch
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#756C60]">
                    Carefully packaged with flexible local & nationwide delivery.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border border-[#EAE3D7] bg-[#FCFBF8] p-3.5">
                <ShieldCheck
                  size={18}
                  strokeWidth={1.5}
                  className="mt-0.5 shrink-0 text-[#A18454]"
                />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#171512]">
                    Curated Authenticity
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#756C60]">
                    Every bottle is inspected for freshness and presentation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Editorial Feature Banner */}
        <section className="border-y border-[#E6DED2] bg-[#FCFBF8]">
          <div className="mx-auto max-w-[1040px] px-5 py-16 text-center sm:px-8 sm:py-22">
            <span className="text-[9px] font-semibold uppercase tracking-[0.32em] text-[#A18454]">
              The Fragrance Experience
            </span>

            <h2 className="mt-4 font-serif text-3xl font-normal leading-tight text-[#171512] sm:text-4xl lg:text-[44px]">
              A scent worth{' '}
              <span className="italic text-[#B18B50]">remembering.</span>
            </h2>

            <p className="mx-auto mt-5 max-w-[620px] text-[13.5px] leading-[2] text-[#756C60]">
              {product.description ||
                `${product.name} is part of the Fay'sParfique edit—chosen to linger softly in memory and elevate everyday moments into signature impressions.`}
            </p>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-14">
            <div className="mb-9 flex items-end justify-between gap-4">
              <div>
                <p className="mb-2.5 text-[9px] font-semibold uppercase tracking-[0.28em] text-[#A18454]">
                  More to Discover
                </p>

                <h2 className="font-serif text-3xl font-normal text-[#171512] sm:text-4xl">
                  You may also{' '}
                  <span className="italic text-[#B18B50]">love.</span>
                </h2>
              </div>

              <Link
                to="/shop"
                className="hidden items-center gap-2 border-b border-[#B18B50] pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#171512] transition-colors hover:text-[#A18454] sm:inline-flex"
              >
                Shop All
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-3.5 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
              {relatedProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  onToggleWishlist={handleToggleWishlist}
                  isWishlisted={wishlistIds.includes(item.id)}
                />
              ))}
            </div>

            <div className="mt-10 text-center sm:hidden">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 border border-[#171512] px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#171512]"
              >
                Shop All Fragrances
                <ArrowRight size={13} />
              </Link>
            </div>
          </section>
        )}

        {/* Mobile Sticky Action Bar */}
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 border-t border-[#E2DACB] bg-[#FCFBF8]/95 px-3.5 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
          <div className="min-w-0">
            <p className="truncate text-[9.5px] uppercase tracking-[0.14em] text-[#81796E]">
              {activeVariant?.label || product.size || 'Standard'} · Qty {quantity}
            </p>

            <p className="font-serif text-lg leading-tight text-[#171512] tabular-nums">
              {formatPrice(unitPrice * quantity)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleToggleWishlist(product)}
              aria-label={
                isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'
              }
              className={`flex h-10 w-10 items-center justify-center border transition ${
                isWishlisted
                  ? 'border-[#B18B50] bg-[#F4EFE4] text-[#B18B50]'
                  : 'border-[#DDD4C6] bg-[#FCFBF8] text-[#171512]'
              }`}
            >
              <Heart
                size={15}
                strokeWidth={1.7}
                fill={isWishlisted ? 'currentColor' : 'none'}
              />
            </button>

            <button
              type="button"
              onClick={openWhatsAppModal}
              disabled={!inStock || checkoutLoading}
              aria-label="Order via WhatsApp"
              className="flex h-10 items-center justify-center gap-1.5 border border-[#B18B50] bg-[#FCFBF8] px-3 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#171512] transition active:scale-[0.99] disabled:opacity-45"
            >
              <MessageCircle size={14} />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!inStock}
              className="flex h-10 items-center justify-center gap-1.5 bg-[#171512] px-3.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#E8D5B2] transition active:scale-[0.99] disabled:opacity-45"
            >
              {added ? (
                <>
                  <Check size={14} />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag size={14} />
                  <span>{inStock ? 'Add' : 'Sold Out'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Pop-Up Modal to Collect Name, Phone & Address Before WhatsApp Redirect */}
        {modalOpen && (
          <div
            ref={dialogRef}
            className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-whatsapp-modal-title"
          >
            {/* Backdrop */}
            <div
              onClick={() => !checkoutLoading && setModalOpen(false)}
              className="fixed inset-0 bg-[#11100E]/60"
            />

            {/* Modal Card */}
            <div className="relative z-10 max-h-[88dvh] w-full max-w-md overflow-y-auto overscroll-contain border border-[#E2DACB] bg-[#FCFBF8] p-5 text-[#171512] shadow-[0_24px_70px_rgba(17,16,14,0.28)] sm:p-7">
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-[#EAE3D7] pb-4">
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <span className="h-px w-5 bg-[#B18B50]" />
                    <span className="text-[9px] font-semibold uppercase tracking-[0.26em] text-[#A18454]">
                      Before Redirecting
                    </span>
                  </div>

                  <h2
                    id="product-whatsapp-modal-title"
                    className="font-serif text-2xl font-normal text-[#171512]"
                  >
                    Delivery Details
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={checkoutLoading}
                  aria-label="Close delivery details modal"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E6DED2] bg-[#F8F6F1] text-[#514A40] transition-colors hover:border-[#171512] hover:text-[#171512] disabled:opacity-40"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Selected Fragrance Summary Strip */}
              <div className="mt-4 flex items-center justify-between gap-3 border border-[#EAE3D7] bg-[#F8F6F1] px-3.5 py-2.5 text-xs">
                <span className="truncate text-[#6F665B]">
                  {product.name} ({activeVariant?.label || product.size || 'Standard'}) × {quantity}
                </span>
                <span className="shrink-0 font-semibold text-[#171512] tabular-nums">
                  {formatPrice(unitPrice * quantity)}
                </span>
              </div>

              {/* Form */}
              <form
                onSubmit={handleConfirmWhatsAppOrder}
                noValidate
                className="mt-4 space-y-3.5"
              >
                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 border border-[#E2B8B0] bg-[#FDF4F2] px-3 py-2.5 text-[11.5px] leading-snug text-[#9C4A3B]"
                  >
                    <AlertCircle
                      size={15}
                      className="mt-0.5 shrink-0 text-[#9C4A3B]"
                    />
                    <span>
                      {formError}
                      {orderUncertain && (
                        <a
                          href={whatsappLink(
                            `Hello! Please check whether my order for ${product.name} was received. Name: ${customerName.trim()}, Phone: ${customerPhone.trim()}`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 block font-semibold underline"
                        >
                          Check on WhatsApp
                        </a>
                      )}
                    </span>
                  </div>
                )}

                {/* Name */}
                <div>
                  <label
                    htmlFor="pd-modal-customer-name"
                    className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                  >
                    Full Name <span className="text-[#9C4A3B]">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="pd-modal-customer-name"
                    maxLength={80}
                    required
                    aria-invalid={isNameInvalid}
                    aria-describedby={
                      isNameInvalid ? 'pd-modal-customer-name-error' : undefined
                    }
                    type="text"
                    autoComplete="name"
                    value={customerName}
                    onBlur={() => markTouched('name')}
                    onChange={(e) => {
                      setCustomerName(e.target.value)
                      if (formError) setFormError('')
                    }}
                    placeholder="e.g. Amaka Okafor"
                    className={`mt-1.5 h-11 w-full border bg-[#F8F6F1] px-3.5 text-base text-[#171512] placeholder-[#9B9285] transition-colors focus:bg-white focus:outline-none sm:text-[13px] ${
                      isNameInvalid
                        ? 'border-[#9C4A3B] focus:border-[#9C4A3B]'
                        : 'border-[#DDD4C6] focus:border-[#B18B50]'
                    }`}
                  />
                  <FieldError
                    id="pd-modal-customer-name-error"
                    message={isNameInvalid && fieldErrors.name}
                  />
                </div>

                {/* Phone Number */}
                <div>
                  <label
                    htmlFor="pd-modal-customer-phone"
                    className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                  >
                    Phone Number <span className="text-[#9C4A3B]">*</span>
                  </label>
                  <input
                    ref={phoneInputRef}
                    id="pd-modal-customer-phone"
                    maxLength={24}
                    required
                    aria-invalid={isPhoneInvalid}
                    aria-describedby={
                      isPhoneInvalid ? 'pd-modal-customer-phone-error' : undefined
                    }
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={customerPhone}
                    onBlur={() => markTouched('phone')}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value)
                      if (formError) setFormError('')
                    }}
                    placeholder="e.g. 0801 234 5678"
                    className={`mt-1.5 h-11 w-full border bg-[#F8F6F1] px-3.5 text-base text-[#171512] placeholder-[#9B9285] transition-colors focus:bg-white focus:outline-none sm:text-[13px] ${
                      isPhoneInvalid
                        ? 'border-[#9C4A3B] focus:border-[#9C4A3B]'
                        : 'border-[#DDD4C6] focus:border-[#B18B50]'
                    }`}
                  />
                  <FieldError
                    id="pd-modal-customer-phone-error"
                    message={isPhoneInvalid && fieldErrors.phone}
                  />
                </div>

                {/* Delivery Address */}
                <div>
                  <label
                    htmlFor="pd-modal-delivery-address"
                    className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                  >
                    Delivery Address <span className="text-[#9C4A3B]">*</span>
                  </label>
                  <textarea
                    ref={addressInputRef}
                    id="pd-modal-delivery-address"
                    maxLength={300}
                    required
                    aria-invalid={isAddressInvalid}
                    aria-describedby={
                      isAddressInvalid ? 'pd-modal-delivery-address-error' : undefined
                    }
                    rows={2}
                    autoComplete="street-address"
                    value={deliveryAddress}
                    onBlur={() => markTouched('address')}
                    onChange={(e) => {
                      setDeliveryAddress(e.target.value)
                      if (formError) setFormError('')
                    }}
                    placeholder="Street, landmark, city or state..."
                    className={`mt-1.5 w-full resize-none border bg-[#F8F6F1] px-3.5 py-2.5 text-base text-[#171512] placeholder-[#9B9285] transition-colors focus:bg-white focus:outline-none sm:text-[12.5px] ${
                      isAddressInvalid
                        ? 'border-[#9C4A3B] focus:border-[#9C4A3B]'
                        : 'border-[#DDD4C6] focus:border-[#B18B50]'
                    }`}
                  />
                  <FieldError
                    id="pd-modal-delivery-address-error"
                    message={isAddressInvalid && fieldErrors.address}
                  />
                </div>

                {/* Optional Gift / Delivery Note */}
                <div>
                  <label
                    htmlFor="pd-modal-order-note"
                    className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                  >
                    Gift or Delivery Note (Optional)
                  </label>
                  <input
                    id="pd-modal-order-note"
                    maxLength={300}
                    type="text"
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    placeholder="e.g. Gift wrapping or preferred drop-off window..."
                    className="mt-1.5 h-11 w-full border border-[#DDD4C6] bg-[#F8F6F1] px-3.5 text-base text-[#171512] placeholder-[#9B9285] transition-colors focus:border-[#B18B50] focus:bg-white focus:outline-none sm:text-[13px]"
                  />
                </div>

                {/* Submit to WhatsApp */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={checkoutLoading}
                    className="flex min-h-[50px] w-full items-center justify-center gap-2.5 bg-[#171512] px-5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2] shadow-[0_10px_24px_rgba(23,21,18,0.14)] transition-all duration-200 hover:bg-[#B18B50] hover:text-[#171512] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <MessageCircle size={16} strokeWidth={1.75} />
                    {checkoutLoading
                      ? 'Creating Order...'
                      : 'Continue to WhatsApp'}
                  </button>

                  <p className="mt-2.5 text-center text-[10px] leading-relaxed text-[#7F766A]">
                    Saves your order and opens WhatsApp with your details ready to send.
                  </p>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </>
  )
}