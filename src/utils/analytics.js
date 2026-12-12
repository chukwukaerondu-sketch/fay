
/**
 * Fay'sParfique - Storefront Analytics
 * Version: 1.1.0
 * Location: src/utils/analytics.js
 *
 * Backend:
 * POST /wp-json/fay-admin/v1/analytics/track
 * POST /wp-json/fay-admin/v1/analytics/attribute-order
 */

const API_URL =
  'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1/analytics'

const VISITOR_KEY = 'fay_analytics_visitor'
const SESSION_KEY = 'fay_analytics_session'
const SESSION_ACTIVITY_KEY = 'fay_analytics_last_activity'

const SESSION_TIMEOUT = 30 * 60 * 1000

const ALLOWED_EVENTS = new Set([
  'page_view',
  'product_viewed',
  'category_viewed',

  'search',
  'search_performed',

  'add_to_cart',
  'remove_from_cart',
  'cart_viewed',
  'cart_cleared',
  'cart_item_removed',

  'cart_quantity_increased',
  'cart_quantity_decreased',
  'cart_item_quantity_increased',
  'cart_item_quantity_decreased',
  'product_quantity_changed',

  'checkout_started',
  'whatsapp_checkout_started',
  'checkout_validation_failed',

  'order_created',
  'order_creation_failed',
  'whatsapp_redirected',

  'wishlist_added',
  'wishlist_removed',

  'product_shared',
  'product_variant_selected',
])

function createId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }

  return `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2)}-${Math.random().toString(36).slice(2)}`
}

function safeStorageGet(storage, key) {
  try {
    return storage?.getItem(key) || null
  } catch {
    return null
  }
}

function safeStorageSet(storage, key, value) {
  try {
    storage?.setItem(key, value)
  } catch {
    // Analytics must never interrupt shopping.
  }
}

function getVisitorId() {
  if (typeof localStorage === 'undefined') {
    return createId()
  }

  let id = safeStorageGet(localStorage, VISITOR_KEY)

  if (!id) {
    id = createId()
    safeStorageSet(localStorage, VISITOR_KEY, id)
  }

  return id
}

function getSessionId() {
  if (typeof sessionStorage === 'undefined') {
    return createId()
  }

  const now = Date.now()

  const lastActivity = Number(
    safeStorageGet(sessionStorage, SESSION_ACTIVITY_KEY) || 0
  )

  let sessionId = safeStorageGet(sessionStorage, SESSION_KEY)

  if (
    !sessionId ||
    !lastActivity ||
    now - lastActivity > SESSION_TIMEOUT
  ) {
    sessionId = createId()

    safeStorageSet(
      sessionStorage,
      SESSION_KEY,
      sessionId
    )
  }

  safeStorageSet(
    sessionStorage,
    SESSION_ACTIVITY_KEY,
    String(now)
  )

  return sessionId
}

function getDeviceType() {
  const ua = navigator.userAgent || ''

  if (/tablet|ipad/i.test(ua)) return 'tablet'
  if (/mobile|android|iphone|ipod/i.test(ua)) return 'mobile'

  return 'desktop'
}

function getBrowser() {
  const ua = navigator.userAgent || ''

  if (/Edg\//.test(ua)) return 'Edge'
  if (/Firefox\//.test(ua)) return 'Firefox'
  if (/SamsungBrowser\//.test(ua)) return 'Samsung Internet'
  if (/OPR\//.test(ua)) return 'Opera'
  if (/Chrome\//.test(ua)) return 'Chrome'
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return 'Safari'

  return 'Other'
}

function getAttribution() {
  const params = new URLSearchParams(window.location.search)

  return {
    source: params.get('utm_source') || '',
    medium: params.get('utm_medium') || '',
    campaign: params.get('utm_campaign') || '',
    referrer: document.referrer || '',
  }
}

/**
 * Convert frontend properties into the flat structure
 * expected by the WordPress PHP backend.
 *
 * Customer personal information is deliberately excluded.
 */
function normalizeProperties(properties = {}) {
  const normalized = {}

  const aliases = {
    productId: ['productId', 'product_id'],
    productName: ['productName', 'product_name'],
    category: ['category', 'categoryName', 'category_name'],
    quantity: ['quantity'],
    value: ['value', 'subtotal', 'total'],
    currency: ['currency'],
    source: ['source'],
    medium: ['medium'],
    campaign: ['campaign'],
    referrerHost: ['referrerHost', 'referrer_host'],
    device: ['device', 'device_type'],
  }

  for (const [target, keys] of Object.entries(aliases)) {
    for (const key of keys) {
      if (
        properties[key] !== undefined &&
        properties[key] !== null
      ) {
        normalized[target] = properties[key]
        break
      }
    }
  }

  // Keep event-specific non-personal information.
  const reserved = new Set([
    ...Object.values(aliases).flat(),
    'name',
    'customerName',
    'customer_name',
    'phone',
    'customerPhone',
    'customer_phone',
    'address',
    'customerAddress',
    'customer_address',
    'note',
    'customerNote',
    'customer_note',
    'email',
    'customerEmail',
    'customer_email',
  ])

  for (const [key, value] of Object.entries(properties)) {
    if (
      reserved.has(key) ||
      value === undefined ||
      typeof value === 'function'
    ) {
      continue
    }

    if (
      value === null ||
      ['string', 'number', 'boolean'].includes(typeof value)
    ) {
      normalized[key] = value
    }
  }

  return normalized
}

function createEvent(eventName, properties = {}) {
  const attribution = getAttribution()

  const normalized = normalizeProperties(properties)

  const source = normalized.source || attribution.source || ''
  const medium = normalized.medium || attribution.medium || ''
  const campaign = normalized.campaign || attribution.campaign || ''

  const referrer = attribution.referrer

  let referrerHost = ''

  if (referrer) {
    try {
      referrerHost = new URL(referrer).hostname
    } catch {
      referrerHost = ''
    }
  }

  const event = {
    eventId: createId(),
    event: eventName,

    path: window.location.pathname.slice(0, 500),

    device: getDeviceType(),

    source: source || undefined,
    medium: medium || undefined,
    campaign: campaign || undefined,

    referrer: referrer || undefined,
    referrerHost: referrerHost || undefined,
  }

  if (normalized.productId !== undefined) {
    event.productId = normalized.productId
  }

  if (normalized.productName !== undefined) {
    event.productName = normalized.productName
  }

  if (normalized.category !== undefined) {
    event.category = normalized.category
  }

  if (normalized.quantity !== undefined) {
    event.quantity = normalized.quantity
  }

  if (normalized.value !== undefined) {
    event.value = normalized.value
  }

  if (normalized.currency !== undefined) {
    event.currency = normalized.currency
  }

  return event
}

async function sendPayload(payload) {
  try {
    const response = await fetch(`${API_URL}/track`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      keepalive: true,
      credentials: 'omit',
    })

    if (!response.ok) {
      console.warn(
        'Fay analytics request failed:',
        response.status
      )

      return false
    }

    const result = await response.json()

    return result?.success === true
  } catch (error) {
    console.warn(
      'Fay analytics could not connect:',
      error?.message || error
    )

    return false
  }
}

export function trackEvent(eventName, properties = {}) {
  if (
    typeof window === 'undefined' ||
    typeof navigator === 'undefined' ||
    typeof document === 'undefined'
  ) {
    return Promise.resolve(false)
  }

  if (!ALLOWED_EVENTS.has(eventName)) {
    console.warn(
      `Fay analytics: unsupported event "${eventName}"`
    )

    return Promise.resolve(false)
  }

  try {
    const event = createEvent(eventName, properties)

    const payload = {
      visitorId: getVisitorId(),
      sessionId: getSessionId(),
      events: [event],
    }

    return sendPayload(payload)
  } catch (error) {
    console.warn(
      'Fay analytics error:',
      error?.message || error
    )

    return Promise.resolve(false)
  }
}

export function trackPageView(properties = {}) {
  return trackEvent('page_view', properties)
}

/**
 * Legacy compatibility helper.
 *
 * This records order creation for the storefront funnel.
 * It does NOT represent a confirmed payment.
 */
export function attributeOrder(orderId) {
  if (!orderId) {
    return Promise.resolve(false)
  }

  return trackEvent('order_created', {
    order_id: String(orderId).slice(0, 64),
  })
}

export const analytics = {
  track: trackEvent,
  trackPageView,
  attributeOrder,
  getVisitorId,
  getSessionId,
}

export default analytics
