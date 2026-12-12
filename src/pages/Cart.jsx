
import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Helmet } from 'react-helmet-async'
import {
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ShieldCheck,
  Truck,
  MessageCircle,
  Sparkles,
  AlertCircle,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

import useCartStore from '../store/cartstore'
import { formatPrice } from '../data/mockData'
import { trackEvent, trackPageView } from '../utils/analytics'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'
const WHATSAPP_NUMBER = '2347012387409'

const Cart = () => {
  const items = useCartStore((state) => state.items)
  const increaseQuantity = useCartStore((state) => state.increaseQuantity)
  const decreaseQuantity = useCartStore((state) => state.decreaseQuantity)
  const removeFromCart = useCartStore((state) => state.removeFromCart)
  const clearCart = useCartStore((state) => state.clearCart)
  const getCartCount = useCartStore((state) => state.getCartCount)
  const getCartTotal = useCartStore((state) => state.getCartTotal)

  const [orderNote, setOrderNote] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [formError, setFormError] = useState('')
  const [touchedFields, setTouchedFields] = useState({})
  const [checkoutLoading, setCheckoutLoading] = useState(false)

  const nameInputRef = useRef(null)
  const phoneInputRef = useRef(null)
  const addressInputRef = useRef(null)
  const didAutoFocusRef = useRef(false)

  const subtotal = getCartTotal()
  const itemCount = getCartCount()

  // Analytics: Track cart page view once.
  useEffect(() => {
    trackPageView({
      page_type: 'cart',
    })

    trackEvent('cart_viewed', {
      item_count: itemCount,
      value: subtotal,
      currency: 'NGN',
    })
  }, [])

  // Focus once when modal opens so typing on mobile isn't interrupted
  useEffect(() => {
    if (!modalOpen) {
      didAutoFocusRef.current = false
      return
    }

    if (!didAutoFocusRef.current) {
      didAutoFocusRef.current = true
      const focusTimer = setTimeout(() => {
        if (!customerName.trim()) {
          nameInputRef.current?.focus()
        } else if (!customerPhone.trim()) {
          phoneInputRef.current?.focus()
        } else if (!deliveryAddress.trim()) {
          addressInputRef.current?.focus()
        } else {
          nameInputRef.current?.focus()
        }
      }, 80)

      return () => clearTimeout(focusTimer)
    }
  }, [modalOpen, customerName, customerPhone, deliveryAddress])

  useEffect(() => {
    if (!modalOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !checkoutLoading) {
        setModalOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [modalOpen, checkoutLoading])

  // Supports carts containing multiple sizes of the same perfume.
  const getItemIdentifier = (item) => ({
    id: item.id,
    variantId: item.variantId || item.selectedSize || 'default',
  })

  const handleIncrease = (item) => {
    const identifier = getItemIdentifier(item)

    increaseQuantity(identifier.id, identifier.variantId)

    trackEvent('cart_quantity_increased', {
      product_id: item.id,
      product_name: item.name,
      variant_id: identifier.variantId,
      previous_quantity: item.quantity,
      quantity: item.quantity + 1,
      currency: 'NGN',
    })
  }

  const handleDecrease = (item) => {
    if (item.quantity <= 1) return

    const identifier = getItemIdentifier(item)

    decreaseQuantity(identifier.id, identifier.variantId)

    trackEvent('cart_quantity_decreased', {
      product_id: item.id,
      product_name: item.name,
      variant_id: identifier.variantId,
      previous_quantity: item.quantity,
      quantity: item.quantity - 1,
      currency: 'NGN',
    })
  }

  const handleRemove = (item) => {
    const identifier = getItemIdentifier(item)

    removeFromCart(identifier.id, identifier.variantId)

    trackEvent('cart_item_removed', {
      product_id: item.id,
      product_name: item.name,
      variant_id: identifier.variantId,
      quantity: item.quantity,
      currency: 'NGN',
    })
  }

  const openCheckoutModal = () => {
    if (!items.length || checkoutLoading) return

    trackEvent('checkout_started', {
      checkout_method: 'whatsapp',
      item_count: itemCount,
      value: subtotal,
      currency: 'NGN',
    })

    setFormError('')
    setModalOpen(true)
  }

  const markTouched = (field) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }))
  }

  const handleConfirmWhatsAppOrder = async (e) => {
    e.preventDefault()
    if (!items.length || checkoutLoading) return

    const trimmedName = customerName.trim()
    const trimmedPhone = customerPhone.trim()
    const trimmedAddress = deliveryAddress.trim()

    if (!trimmedName || !trimmedPhone || !trimmedAddress) {
      trackEvent('checkout_validation_failed', {
        checkout_method: 'whatsapp',
        missing_name: !trimmedName,
        missing_phone: !trimmedPhone,
        missing_address: !trimmedAddress,
      })

      setTouchedFields({
        name: true,
        phone: true,
        address: true,
      })
      setFormError(
        'Please complete your name, phone number, and delivery address.'
      )

      if (!trimmedName) {
        nameInputRef.current?.focus()
      } else if (!trimmedPhone) {
        phoneInputRef.current?.focus()
      } else {
        addressInputRef.current?.focus()
      }
      return
    }

    setFormError('')
    setCheckoutLoading(true)

    try {
      const orderPayload = {
        customerName: trimmedName,
        phone: trimmedPhone,
        address: trimmedAddress,
        note: orderNote.trim(),
        items: items.map((item) => ({
          productId: item.id,
          name: item.name,
          quantity: item.quantity || 1,
          price: Number(item.price) || 0,
        })),
      }

      const res = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      })

      const data = await res.json().catch(() => null)
      if (!res.ok || data?.success === false) {
        throw new Error(
          data?.message ||
            data?.data?.message ||
            'Unable to create your order before redirecting to WhatsApp.'
        )
      }

      const createdOrder = data?.data?.order
      const orderRef = createdOrder?.number || createdOrder?.id || ''

      // Analytics: Order creation is not confirmation of payment.
      trackEvent('order_created', {
        order_id: createdOrder?.id || null,
        order_number: createdOrder?.number || null,
        item_count: itemCount,
        checkout_method: 'whatsapp',
        currency: 'NGN',
      })

      const orderDetails = items
        .map((item, index) => {
          const sizeLabel = item.selectedSize || item.size || 'Standard Size'

          return (
            `${index + 1}. ${item.name}\n` +
            `   Size: ${sizeLabel}\n` +
            `   Quantity: ${item.quantity}\n` +
            `   Unit Price: ${formatPrice(item.price)}\n` +
            `   Subtotal: ${formatPrice(item.price * item.quantity)}`
          )
        })
        .join('\n\n')

      const noteLine = orderNote.trim()
        ? `\n   Gift / Extra Note: ${orderNote.trim()}`
        : ''

      const orderRefLine = orderRef ? `Order Reference: #${orderRef}\n` : ''

      const message = [
        "Hello Fay'sParfique! I'd like to place an order.",
        orderRefLine ? orderRefLine.trim() : '',
        '',
        'CUSTOMER DETAILS',
        '--------------------------------',
        `Name: ${trimmedName}`,
        `Phone: ${trimmedPhone}`,
        `Delivery Address: ${trimmedAddress}${noteLine}`,
        '',
        'MY ORDER',
        '--------------------------------',
        orderDetails,
        '',
        '--------------------------------',
        `Total Items: ${itemCount}`,
        `Estimated Subtotal: ${formatPrice(subtotal)}`,
        '',
        'Please confirm product availability and delivery fees.',
        'Thank you!',
      ]
        .filter((line, idx, arr) => {
          if (line === '' && arr[idx - 1] === '') return false
          return true
        })
        .join('\n')

      const baseUrl = WHATSAPP_NUMBER.trim()
        ? `https://wa.me/${WHATSAPP_NUMBER.trim()}`
        : 'https://wa.me/'

      const whatsappUrl = `${baseUrl}?text=${encodeURIComponent(message)}`

      clearCart()
      setOrderNote('')
      setModalOpen(false)
      toast.success(
        orderRef
          ? `Order #${orderRef} created. Redirecting to WhatsApp...`
          : 'Order created. Redirecting to WhatsApp...'
      )

      const openedWindow = window.open(
        whatsappUrl,
        '_blank',
        'noopener,noreferrer'
      )

      // Analytics: WhatsApp redirect is not a completed purchase.
      trackEvent('whatsapp_redirected', {
        order_id: createdOrder?.id || null,
        order_number: createdOrder?.number || null,
        item_count: itemCount,
        checkout_method: 'whatsapp',
      })

      if (!openedWindow) {
        window.location.href = whatsappUrl
      }
    } catch (err) {
      const msg = err.message || 'Could not create order.'
      setFormError(msg)
      toast.error(msg)

      trackEvent('order_creation_failed', {
        checkout_method: 'whatsapp',
        item_count: itemCount,
      })
    } finally {
      setCheckoutLoading(false)
    }
  }

  const isNameInvalid = touchedFields.name && !customerName.trim()
  const isPhoneInvalid = touchedFields.phone && !customerPhone.trim()
  const isAddressInvalid = touchedFields.address && !deliveryAddress.trim()

  return (
    <>
      <Helmet>
        <title>Shopping Bag | Fay'sParfique</title>
        <meta
          name="description"
          content="Review your selected fragrances and place your order with Fay'sParfique."
        />
      </Helmet>

      <main className="min-h-screen overflow-x-clip bg-[#F8F6F1] px-4 pb-32 pt-5 text-[#171512] sm:px-6 sm:pb-24 sm:pt-10 lg:px-12">
        <div className="mx-auto max-w-[1380px]">
          {/* Page Header */}
          <header className="mb-6 border-b border-[#E2DACB] pb-5 sm:mb-10 sm:pb-7">
            <div className="mb-4 flex items-center justify-between gap-2 sm:mb-5">
              <Link
                to="/shop"
                className="inline-flex min-h-[36px] items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#777168] transition-colors hover:text-[#171512]"
              >
                <ArrowLeft size={14} />
                Continue Shopping
              </Link>

              <span className="border border-[#E2DACB] bg-[#FCFBF8] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#777168] tabular-nums sm:hidden">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="mb-1.5 flex items-center gap-2.5 sm:mb-2 sm:gap-3">
                  <span className="h-px w-5 bg-[#B18B50] sm:w-7" />
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.24em] text-[#A18454] sm:text-[10px] sm:tracking-[0.26em]">
                    Your Selection
                  </span>
                </div>

                <h1 className="font-serif text-[32px] font-normal leading-none tracking-[-0.02em] text-[#171512] sm:text-5xl">
                  Shopping Bag
                </h1>
              </div>

              <p className="hidden text-[11px] font-medium uppercase tracking-[0.18em] text-[#777168] tabular-nums sm:block">
                {itemCount} {itemCount === 1 ? 'Fragrance' : 'Fragrances'}
              </p>
            </div>
          </header>

          {items.length === 0 ? (
            /* Empty Bag */
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mx-auto flex min-h-[360px] max-w-lg flex-col items-center justify-center border border-[#E6DED2] bg-[#FCFBF8] px-5 py-12 text-center shadow-[0_18px_45px_rgba(23,21,18,0.04)] sm:min-h-[420px] sm:px-6 sm:py-14"
            >
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#E6DED2] bg-[#F4EFE6] sm:mb-6 sm:h-20 sm:w-20">
                <ShoppingBag
                  size={26}
                  strokeWidth={1.35}
                  className="text-[#B18B50]"
                />
              </div>

              <span className="text-[9px] font-semibold uppercase tracking-[0.28em] text-[#A18454]">
                Fay'sParfique Bag
              </span>

              <h2 className="mt-2 font-serif text-2xl font-normal text-[#171512] sm:text-3xl">
                Your bag is waiting
              </h2>

              <p className="mt-2.5 mb-7 max-w-xs text-[13px] leading-[1.8] text-[#756C60] sm:mb-8 sm:max-w-sm">
                You haven't selected any scents yet. Explore our collection
                to find a fragrance that feels unmistakably yours.
              </p>

              <Link
                to="/shop"
                style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
                className="inline-flex min-h-[48px] w-full max-w-[260px] items-center justify-center gap-2.5 px-6 py-3.5 text-[10px] font-semibold uppercase tracking-[0.2em] transition-all duration-200 hover:opacity-90"
              >
                <Sparkles size={14} style={{ color: '#E8D5B2' }} />
                <span style={{ color: '#E8D5B2' }}>Explore Collection</span>
                <ArrowRight size={15} style={{ color: '#E8D5B2' }} />
              </Link>
            </motion.div>
          ) : (
            <div className="grid items-start gap-8 lg:grid-cols-[1fr_390px] lg:gap-10 xl:gap-14">
              {/* Cart Items */}
              <section aria-label="Selected fragrances" className="min-w-0">
                <div className="mb-4 hidden grid-cols-[1fr_135px_125px] border-b border-[#E2DACB] pb-3.5 text-[9.5px] font-semibold uppercase tracking-[0.22em] text-[#8B857C] sm:grid">
                  <span>Fragrance</span>
                  <span className="text-center">Quantity</span>
                  <span className="text-right">Subtotal</span>
                </div>

                <div className="space-y-3.5 sm:space-y-0 sm:divide-y sm:divide-[#E2DACB] sm:border-b sm:border-[#E2DACB]">
                  <AnimatePresence initial={false}>
                    {items.map((item) => {
                      const sizeLabel =
                        item.selectedSize || item.size || 'Standard Size'

                      const rowKey = `${item.id}-${
                        item.variantId || item.selectedSize || 'default'
                      }`

                      return (
                        <motion.article
                          key={rowKey}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          transition={{ duration: 0.22 }}
                          className="border border-[#E6DED2] bg-[#FCFBF8] p-3.5 shadow-[0_8px_24px_rgba(23,21,18,0.03)] sm:grid sm:grid-cols-[1fr_135px_125px] sm:items-center sm:gap-5 sm:border-x-0 sm:border-t-0 sm:bg-transparent sm:px-0 sm:py-7 sm:shadow-none"
                        >
                          {/* Product Information */}
                          <div className="flex min-w-0 gap-3.5 sm:gap-5">
                            <Link
                              to={`/product/${item.id}`}
                              className="group relative h-24 w-20 shrink-0 overflow-hidden border border-[#EAE3D7] bg-[#EFECE6] sm:h-36 sm:w-28"
                            >
                              <img
                                src={item.image || item.images?.[0] || ''}
                                alt={item.name}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none'
                                }}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />

                              {!item.image && !item.images?.[0] && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <ShoppingBag
                                    size={22}
                                    className="text-[#B18B50]"
                                  />
                                </div>
                              )}
                            </Link>

                            <div className="flex min-w-0 flex-1 flex-col justify-between sm:justify-center">
                              <div>
                                <p className="truncate text-[9px] font-semibold uppercase tracking-[0.2em] text-[#A18454]">
                                  {item.brand ||
                                    item.scentFamily ||
                                    "Fay'sParfique"}
                                </p>

                                <Link
                                  to={`/product/${item.id}`}
                                  className="mt-1 block truncate font-serif text-lg font-normal leading-snug text-[#171512] transition-colors hover:text-[#A18454] sm:text-xl"
                                >
                                  {item.name}
                                </Link>

                                <p className="mt-0.5 truncate text-[11px] text-[#756C60] sm:mt-1 sm:text-[11.5px]">
                                  {sizeLabel}
                                </p>
                              </div>

                              <div className="mt-2 flex items-baseline justify-between gap-2 sm:mt-2.5 sm:justify-start">
                                <p className="text-[13px] font-medium text-[#171512] tabular-nums">
                                  {formatPrice(item.price)}
                                  <span className="ml-1 text-[10px] font-normal text-[#8A8174]">
                                    each
                                  </span>
                                </p>

                                <p className="text-[13px] font-semibold text-[#171512] tabular-nums sm:hidden">
                                  {formatPrice(item.price * item.quantity)}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemove(item)}
                                className="mt-3.5 hidden w-fit items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#8E867B] transition-colors hover:text-[#9C4A3B] sm:inline-flex"
                              >
                                <Trash2 size={12.5} />
                                Remove
                              </button>
                            </div>
                          </div>

                          {/* Quantity Controls */}
                          <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-[#EFE9DF] pt-3 sm:mt-0 sm:justify-center sm:border-0 sm:pt-0">
                            <div className="inline-flex h-10 items-center border border-[#DDD4C6] bg-[#F8F6F1] sm:bg-[#FCFBF8]">
                              <button
                                type="button"
                                onClick={() => handleDecrease(item)}
                                disabled={item.quantity <= 1}
                                className="flex h-full w-10 items-center justify-center text-[#514A40] transition-colors hover:bg-[#EFE9DF] hover:text-[#171512] disabled:opacity-35 sm:w-9"
                                aria-label={`Decrease ${item.name} quantity`}
                              >
                                <Minus size={14} />
                              </button>

                              <span className="min-w-8 text-center text-xs font-semibold tabular-nums">
                                {item.quantity}
                              </span>

                              <button
                                type="button"
                                onClick={() => handleIncrease(item)}
                                className="flex h-full w-10 items-center justify-center text-[#514A40] transition-colors hover:bg-[#EFE9DF] hover:text-[#171512] sm:w-9"
                                aria-label={`Increase ${item.name} quantity`}
                              >
                                <Plus size={14} />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemove(item)}
                              className="inline-flex min-h-[38px] items-center gap-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#8E867B] transition-colors hover:text-[#9C4A3B] sm:hidden"
                            >
                              <Trash2 size={13.5} />
                              Remove
                            </button>
                          </div>

                          {/* Desktop Subtotal */}
                          <div className="hidden text-right sm:block">
                            <p className="text-sm font-semibold text-[#171512] tabular-nums">
                              {formatPrice(item.price * item.quantity)}
                            </p>
                          </div>
                        </motion.article>
                      )
                    })}
                  </AnimatePresence>
                </div>

                {/* Cart Footer */}
                <div className="mt-5 flex items-center justify-between gap-4 sm:mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      trackEvent('cart_cleared', {
                        item_count: itemCount,
                        value: subtotal,
                        currency: 'NGN',
                      })

                      clearCart()
                    }}
                    className="min-h-[36px] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8E867B] transition-colors hover:text-[#9C4A3B]"
                  >
                    Clear Bag
                  </button>

                  <Link
                    to="/shop"
                    className="inline-flex min-h-[36px] items-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A18454] underline decoration-[#B18B50]/60 underline-offset-4 transition-colors hover:text-[#171512]"
                  >
                    + Add Another Scent
                  </Link>
                </div>
              </section>

              {/* Order Summary */}
              <aside className="lg:sticky lg:top-24">
                <div className="border border-[#E6DED2] bg-[#FCFBF8] p-5 shadow-[0_14px_36px_rgba(23,21,18,0.04)] sm:p-8">
                  <div className="mb-5 flex items-center gap-3 sm:mb-6">
                    <span className="h-px w-6 bg-[#B18B50]" />
                    <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#A18454]">
                      Order Summary
                    </p>
                  </div>

                  <div className="space-y-3.5 border-b border-[#EAE3D7] pb-4 text-[13px] sm:space-y-4 sm:pb-5">
                    <div className="flex items-center justify-between">
                      <span className="text-[#6F665B]">
                        Items ({itemCount})
                      </span>
                      <span className="font-medium text-[#171512] tabular-nums">
                        {formatPrice(subtotal)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[#6F665B]">Delivery</span>
                      <span className="text-[11px] font-medium text-[#A18454]">
                        Confirmed on WhatsApp
                      </span>
                    </div>
                  </div>

                  {/* Optional Gift / Delivery Note */}
                  <div className="mt-4 sm:mt-5">
                    <label
                      htmlFor="cart-order-note"
                      className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                    >
                      Gift or Delivery Note (Optional)
                    </label>

                    <textarea
                      id="cart-order-note"
                      rows={2}
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="e.g. Gift wrapping or preferred delivery window..."
                      className="mt-2 w-full resize-none border border-[#DDD4C6] bg-[#F8F6F1] px-3.5 py-2.5 text-base text-[#171512] placeholder-[#9B9285] focus:border-[#B18B50] focus:bg-[#FCFBF8] focus:outline-none sm:text-[12.5px]"
                    />
                  </div>

                  {/* Total */}
                  <div className="mt-5 flex items-baseline justify-between border-t border-[#EAE3D7] pt-4 sm:pt-5">
                    <span className="font-serif text-lg font-normal text-[#171512] sm:text-xl">
                      Estimated Total
                    </span>

                    <span className="font-serif text-2xl font-normal text-[#171512] tabular-nums">
                      {formatPrice(subtotal)}
                    </span>
                  </div>

                  {/* Opens Details Pop-Up Before WhatsApp Redirect */}
                  <button
                    type="button"
                    onClick={openCheckoutModal}
                    disabled={!items.length || checkoutLoading}
                    className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2.5 bg-[#171512] px-5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2] shadow-[0_10px_24px_rgba(23,21,18,0.12)] transition-all duration-200 hover:bg-[#B18B50] hover:text-[#171512] disabled:cursor-not-allowed disabled:opacity-60 sm:mt-6 sm:min-h-[54px] sm:text-[10px]"
                  >
                    <MessageCircle size={17} strokeWidth={1.75} />
                    Order via WhatsApp
                  </button>

                  <p className="mt-3 text-center text-[10.5px] leading-relaxed text-[#7F766A] sm:mt-3.5">
                    Enter your delivery details in the next step, then review
                    your formatted order on WhatsApp.
                  </p>

                  {/* Assurance */}
                  <div className="mt-5 space-y-3 border-t border-[#EAE3D7] pt-5 sm:mt-6 sm:space-y-3.5">
                    <div className="flex items-start gap-3 text-[11px] leading-relaxed text-[#6F665B]">
                      <Truck
                        size={16}
                        strokeWidth={1.5}
                        className="mt-0.5 shrink-0 text-[#B18B50]"
                      />
                      <span>
                        Direct dispatch and drop-off coordination tailored
                        to your location.
                      </span>
                    </div>

                    <div className="flex items-start gap-3 text-[11px] leading-relaxed text-[#6F665B]">
                      <ShieldCheck
                        size={16}
                        strokeWidth={1.5}
                        className="mt-0.5 shrink-0 text-[#B18B50]"
                      />
                      <span>
                        Personal order support before payment or dispatch.
                      </span>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>

        {/* Mobile Sticky Checkout */}
        {items.length > 0 && (
          <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[#DFD6C7] bg-[#FCFBF8]/95 px-4 py-3 shadow-[0_-8px_24px_rgba(23,21,18,0.06)] backdrop-blur-md lg:hidden">
            <div className="min-w-0">
              <p className="truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-[#81796E]">
                Total ({itemCount} {itemCount === 1 ? 'item' : 'items'})
              </p>

              <p className="font-serif text-xl leading-tight text-[#171512] tabular-nums">
                {formatPrice(subtotal)}
              </p>
            </div>

            <button
              type="button"
              onClick={openCheckoutModal}
              disabled={checkoutLoading}
              className="flex min-h-[44px] shrink-0 items-center justify-center gap-2 bg-[#171512] px-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8D5B2] transition active:scale-[0.98] disabled:opacity-60"
            >
              <MessageCircle size={15} />
              WhatsApp Order
            </button>
          </div>
        )}

        {/* Pop-Up Modal to Collect Name, Phone & Address Before WhatsApp Redirect */}
        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="whatsapp-checkout-modal-title"
          >
            {/* Backdrop */}
            <div
              onClick={() => !checkoutLoading && setModalOpen(false)}
              className="fixed inset-0 bg-[#11100E]/60"
            />

            {/* Modal Card */}
            <div className="relative z-10 max-h-[88vh] w-full max-w-md overflow-y-auto overscroll-contain border border-[#E2DACB] bg-[#FCFBF8] p-5 text-[#171512] shadow-[0_24px_70px_rgba(17,16,14,0.28)] sm:p-7">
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
                    id="whatsapp-checkout-modal-title"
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

              {/* Compact Bag Strip */}
              <div className="mt-4 flex items-center justify-between border border-[#EAE3D7] bg-[#F8F6F1] px-3.5 py-2.5 text-xs">
                <span className="text-[#6F665B]">
                  {itemCount} {itemCount === 1 ? 'fragrance' : 'fragrances'} in bag
                </span>
                <span className="font-semibold text-[#171512] tabular-nums">
                  {formatPrice(subtotal)}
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
                    <span>{formError}</span>
                  </div>
                )}

                {/* Name */}
                <div>
                  <label
                    htmlFor="modal-customer-name"
                    className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                  >
                    Full Name <span className="text-[#9C4A3B">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="modal-customer-name"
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
                </div>

                {/* Phone Number */}
                <div>
                  <label
                    htmlFor="modal-customer-phone"
                    className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                  >
                    Phone Number <span className="text-[#9C4A3B]">*</span>
                  </label>
                  <input
                    ref={phoneInputRef}
                    id="modal-customer-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={customerPhone}
                    onBlur={() => markTouched('phone')}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value)
                      if (formError) setFormError('')
                    }}
                    placeholder="e.g. 0701 238 7409"
                    className={`mt-1.5 h-11 w-full border bg-[#F8F6F1] px-3.5 text-base text-[#171512] placeholder-[#9B9285] transition-colors focus:bg-white focus:outline-none sm:text-[13px] ${
                      isPhoneInvalid
                        ? 'border-[#9C4A3B] focus:border-[#9C4A3B]'
                        : 'border-[#DDD4C6] focus:border-[#B18B50]'
                    }`}
                  />
                </div>

                {/* Delivery Address */}
                <div>
                  <label
                    htmlFor="modal-delivery-address"
                    className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#514A40]"
                  >
                    Delivery Address <span className="text-[#9C4A3B]">*</span>
                  </label>
                  <textarea
                    ref={addressInputRef}
                    id="modal-delivery-address"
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

export default Cart
