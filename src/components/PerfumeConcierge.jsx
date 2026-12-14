import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Sparkles,
  X,
  Send,
  ArrowUpRight,
  RotateCcw,
  MessageCircleHeart,
  SlidersHorizontal,
  Check,
  ShoppingBag,
  MessageCircle,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'

import useCartStore from '../store/cartstore'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'
const WHATSAPP_NUMBER = '2347012387409'

const formatNGN = (amount) => {
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return '₦0'
  return `₦${numeric.toLocaleString('en-NG', {
    maximumFractionDigits: 0,
  })}`
}

const QUICK_PROMPTS = [
  'Warm & sweet for date night',
  'Fresh & citrusy for work',
  'Rich oud or woody trail',
  'For him under ₦65k',
  'For her floral & sweet',
]

const AUDIENCE_OPTIONS = [
  { id: 'any', label: 'Any Audience', value: null },
  { id: 'men', label: 'For Him', value: 'men' },
  { id: 'women', label: 'For Her', value: 'women' },
  { id: 'unisex', label: 'Unisex', value: 'unisex' },
]

const OCCASION_OPTIONS = [
  { id: 'any', label: 'Anytime', keywords: [] },
  {
    id: 'evening',
    label: 'Evening & Date',
    keywords: ['evening', 'night', 'date', 'party', 'warm', 'spicy'],
  },
  {
    id: 'daily',
    label: 'Daily & Office',
    keywords: ['fresh', 'citrus', 'clean', 'office', 'daily', 'day', 'aquatic'],
  },
  {
    id: 'statement',
    label: 'Bold Statement',
    keywords: ['oud', 'wood', 'amber', 'bold', 'rich', 'musk', 'birch'],
  },
]

const VIBE_OPTIONS = [
  { id: 'any', label: 'Any Vibe', keywords: [] },
  {
    id: 'sweet',
    label: 'Sweet & Gourmand',
    keywords: [
      'sweet',
      'vanilla',
      'caramel',
      'praline',
      'dates',
      'fruity',
      'pineapple',
      'peach',
      'plum',
      'litchi',
    ],
  },
  {
    id: 'fresh',
    label: 'Fresh & Citrus',
    keywords: [
      'fresh',
      'citrus',
      'bergamot',
      'lemon',
      'grapefruit',
      'apple',
      'aquatic',
      'clean',
    ],
  },
  {
    id: 'woody',
    label: 'Woody & Spicy',
    keywords: [
      'wood',
      'oud',
      'cinnamon',
      'pepper',
      'musk',
      'amber',
      'spicy',
      'sandalwood',
      'patchouli',
      'birch',
    ],
  },
]

const BUDGET_OPTIONS = [
  { id: 'any', label: 'Any Budget', cap: null },
  { id: '35k', label: 'Up to ₦35k', cap: 35000 },
  { id: '50k', label: 'Up to ₦50k', cap: 50000 },
  { id: '75k', label: 'Up to ₦75k', cap: 75000 },
]

const MOOD_GROUPS = {
  evening: [
    'night',
    'date',
    'evening',
    'party',
    'winter',
    'cozy',
    'warm',
    'spicy',
  ],
  fresh: [
    'fresh',
    'citrus',
    'clean',
    'office',
    'day',
    'daily',
    'summer',
    'bergamot',
    'lemon',
    'aquatic',
    'light',
  ],
  sweet: [
    'sweet',
    'vanilla',
    'caramel',
    'gourmand',
    'praline',
    'dates',
    'fruity',
    'apple',
    'peach',
    'plum',
    'pineapple',
    'litchi',
  ],
  woody: [
    'oud',
    'wood',
    'woody',
    'amber',
    'musk',
    'sandalwood',
    'incense',
    'bourbon',
    'cinnamon',
    'patchouli',
    'birch',
  ],
}

const INITIAL_CONTEXT = {
  budgetCap: null,
  audience: null,
  moods: [],
  excludedTerms: [],
  tokens: [],
  lastQuery: '',
}

const INITIAL_MESSAGES = [
  {
    id: 'welcome',
    sender: 'concierge',
    text: "Tell me the occasion, scent notes you love, who it's for, or your budget in Naira—or open Guided Finder for a tailored match.",
    suggestions: [],
    followUps: [
      'Something sweeter',
      'Fresh & clean instead',
      'Under ₦50,000',
    ],
  },
]

function extractBudgetNaira(text) {
  const normalized = text.toLowerCase().replace(/,/g, '')
  const kMatch = normalized.match(
    /(?:under|below|max|budget|up to|around)?\s*₦?\s*(\d{1,3})\s*k\b/
  )
  if (kMatch) return Number(kMatch[1]) * 1000

  const numMatch = normalized.match(
    /(?:under|below|max|budget|up to|around)?\s*₦?\s*(\d{4,7})\b/
  )
  if (numMatch) return Number(numMatch[1])

  return null
}

function extractAudience(text) {
  const lower = ` ${text.toLowerCase()} `
  if (
    lower.includes(' for him ') ||
    lower.includes(' men ') ||
    lower.includes(' man ') ||
    lower.includes(' masculine ')
  ) {
    return 'men'
  }
  if (
    lower.includes(' for her ') ||
    lower.includes(' women ') ||
    lower.includes(' woman ') ||
    lower.includes(' feminine ')
  ) {
    return 'women'
  }
  if (lower.includes(' unisex ') || lower.includes(' both ')) {
    return 'unisex'
  }
  return null
}

function buildSearchContext(prevContext, rawQuery) {
  const lower = rawQuery.toLowerCase().trim()
  const extractedBudget = extractBudgetNaira(lower)
  const extractedAudience = extractAudience(lower)

  let budgetCap =
    extractedBudget !== null ? extractedBudget : prevContext.budgetCap
  if (lower.includes('any budget') || lower.includes('no budget')) {
    budgetCap = null
  } else if (lower.includes('cheaper') || lower.includes('more affordable')) {
    budgetCap = budgetCap
      ? Math.max(15000, Math.round((budgetCap * 0.8) / 5000) * 5000)
      : 45000
  }

  let audience = extractedAudience || prevContext.audience
  if (lower.includes('any audience') || lower.includes('any gender')) {
    audience = null
  }

  const activeMoods = new Set(prevContext.moods)
  const excluded = new Set(prevContext.excludedTerms)

  const exclusionMatches = lower.matchAll(
    /\b(?:no|without|not|skip|less)\s+([a-z0-9&]+)/g
  )
  for (const match of exclusionMatches) {
    const term = match[1]
    if (term && term.length > 1 && term !== 'too') {
      excluded.add(term)
    }
  }

  if (
    lower.includes('instead') ||
    lower.includes('different') ||
    lower.includes('not ')
  ) {
    Object.entries(MOOD_GROUPS).forEach(([group, words]) => {
      if (words.some((w) => lower.includes(w))) {
        activeMoods.clear()
        activeMoods.add(group)
      }
    })
  } else {
    Object.entries(MOOD_GROUPS).forEach(([group, words]) => {
      if (words.some((w) => lower.includes(w))) {
        activeMoods.add(group)
      }
    })
  }

  const stopWords = new Set([
    'under',
    'below',
    'budget',
    'scent',
    'perfume',
    'fragrance',
    'for',
    'with',
    'and',
    'the',
    'me',
    'something',
    'more',
    'less',
    'instead',
    'around',
    'max',
    'up',
    'to',
    'any',
    'vibe',
    'occasion',
    'please',
    'find',
    'show',
    'want',
    'him',
    'her',
    'men',
    'women',
    'unisex',
  ])

  const queryTokens = lower
    .replace(/₦/g, ' ')
    .split(/[^a-z0-9&]+/)
    .filter(
      (t) =>
        t &&
        t.length > 1 &&
        !stopWords.has(t) &&
        !excluded.has(t) &&
        !/^\d+k?$/.test(t)
    )

  return {
    budgetCap,
    audience,
    moods: Array.from(activeMoods),
    excludedTerms: Array.from(excluded),
    tokens: queryTokens.length ? queryTokens : prevContext.tokens,
    lastQuery: rawQuery,
  }
}

function curateFragrances(products, context) {
  const { budgetCap, audience, moods, excludedTerms, tokens } = context
  const expandedMoodTerms = moods.flatMap((m) => MOOD_GROUPS[m] || [])

  const scored = products
    .filter((p) => p && p.name)
    .map((product) => {
      const price = Number(product.price) || 0
      const withinBudget = budgetCap ? price <= budgetCap : true

      const name = String(product.name || '').toLowerCase()
      const brand = String(product.brand || '').toLowerCase()
      const family = String(
        product.scentFamily || product.fragranceFamily || ''
      ).toLowerCase()
      const rawAudience = String(
        product.audience || product.category || ''
      ).toLowerCase()
      const categoriesArr = Array.isArray(product.categories)
        ? product.categories.join(' ').toLowerCase()
        : ''
      const desc = String(product.description || '').toLowerCase()
      const notes = Array.isArray(product.notes) ? product.notes : []
      const notesLower = notes.join(' ').toLowerCase()
      const blob = `${name} ${brand} ${family} ${rawAudience} ${categoriesArr} ${notesLower} ${desc}`

      const hasExcludedTerm = excludedTerms.some((term) => blob.includes(term))

      const audienceMatches = !audience
        ? true
        : rawAudience.includes(audience) ||
          categoriesArr.includes(audience) ||
          (audience === 'men' &&
            (rawAudience.includes('for him') || blob.includes('for him'))) ||
          (audience === 'women' &&
            (rawAudience.includes('for her') || blob.includes('for her'))) ||
          rawAudience.includes('unisex')

      let score = 0
      const reasons = []

      if (hasExcludedTerm) {
        score -= 40
      }

      if (audience) {
        if (audienceMatches) {
          score += 14
          reasons.push(
            audience === 'men'
              ? 'For Him'
              : audience === 'women'
                ? 'For Her'
                : 'Unisex'
          )
        } else {
          score -= 15
        }
      }

      if (budgetCap) {
        if (withinBudget) {
          score += 16
          reasons.push(`Within ${formatNGN(budgetCap)}`)
        } else {
          score -= 22
        }
      }

      const tokenHits = tokens.filter((t) => blob.includes(t))
      if (tokenHits.length > 0) {
        score += tokenHits.length * 26
        if (name.includes(tokenHits[0])) score += 22
        if (brand.includes(tokenHits[0])) score += 16
        if (notesLower.includes(tokenHits[0])) {
          reasons.push(`${tokenHits[0]} note`)
        }
      }

      const matchedMoods = moods.filter((m) =>
        (MOOD_GROUPS[m] || []).some((word) => blob.includes(word))
      )
      if (matchedMoods.length > 0) {
        score += matchedMoods.length * 16
        reasons.push(matchedMoods.join(' & '))
      }

      if (expandedMoodTerms.some((term) => family.includes(term))) {
        score += 12
      }

      if (product.inStock !== false) {
        score += 6
      } else {
        score -= 8
      }

      if (product.bestseller || product.isNew) {
        score += 3
      }

      const noteSnippet = notes.slice(0, 3).join(', ')

      return {
        product,
        score,
        withinBudget,
        audienceMatches,
        hasExcludedTerm,
        reason:
          reasons.slice(0, 2).join(' · ') ||
          product.scentFamily ||
          'Signature blend',
        noteSnippet,
      }
    })

  const strictMatches = scored
    .filter(
      (entry) =>
        entry.score > 0 &&
        !entry.hasExcludedTerm &&
        (budgetCap ? entry.withinBudget : true) &&
        (audience ? entry.audienceMatches : true)
    )
    .sort((a, b) => b.score - a.score)

  if (strictMatches.length > 0) {
    return strictMatches.slice(0, 3)
  }

  const softMatches = scored
    .filter(
      (entry) =>
        !entry.hasExcludedTerm && (budgetCap ? entry.withinBudget : true)
    )
    .sort((a, b) => b.score - a.score)

  return (softMatches.length ? softMatches : scored)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
}

function DarkActionButton({
  onClick,
  type = 'button',
  disabled = false,
  ariaLabel,
  className = '',
  children,
}) {
  const [hovered, setHovered] = useState(false)
  const bg = disabled ? '#2C2720' : hovered ? '#B18B50' : '#171512'
  const fg = disabled ? '#8E8375' : hovered ? '#171512' : '#E8D5B2'

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      style={{
        backgroundColor: bg,
        borderColor: disabled ? '#3B342B' : hovered ? '#B18B50' : '#C5A46D',
        color: fg,
      }}
      className={`border transition-colors duration-200 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  )
}

export default function PerfumeConcierge() {
  const prefersReducedMotion = useReducedMotion()
  const addToCart = useCartStore((state) => state.addToCart)

  const [open, setOpen] = useState(false)
  const [showHint, setShowHint] = useState(true)
  const [mode, setMode] = useState('chat') // 'chat' | 'finder'
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState(INITIAL_MESSAGES)
  const [products, setProducts] = useState([])
  const [isTyping, setIsTyping] = useState(false)
  const [isTriggerHovered, setIsTriggerHovered] = useState(false)

  const [audienceId, setAudienceId] = useState('any')
  const [occasionId, setOccasionId] = useState('any')
  const [vibeId, setVibeId] = useState('any')
  const [budgetId, setBudgetId] = useState('any')

  const [contextState, setContextState] = useState(INITIAL_CONTEXT)

  const latestMsgRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    let active = true
    fetch(`${API_BASE}/products`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return
        const list = Array.isArray(json?.data?.products)
          ? json.data.products
          : Array.isArray(json?.products)
            ? json.products
            : []
        setProducts(list)
      })
      .catch(() => {
        if (active) setProducts([])
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!showHint || open) return
    const timer = window.setTimeout(() => setShowHint(false), 9000)
    return () => window.clearTimeout(timer)
  }, [showHint, open])

  useEffect(() => {
    if (!open) return
    setShowHint(false)
    const timer = requestAnimationFrame(() => {
      if (mode === 'chat') inputRef.current?.focus()
    })
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(timer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, mode])

  useEffect(() => {
    latestMsgRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    })
  }, [messages, isTyping, open])

  const activeFilterBadges = useMemo(() => {
    const badges = []
    if (contextState.audience) {
      badges.push({
        key: 'audience',
        label:
          contextState.audience === 'men'
            ? 'For Him'
            : contextState.audience === 'women'
              ? 'For Her'
              : 'Unisex',
      })
    }
    if (contextState.budgetCap) {
      badges.push({
        key: 'budget',
        label: `Max ${formatNGN(contextState.budgetCap)}`,
      })
    }
    contextState.moods.forEach((mood) => {
      badges.push({
        key: `mood-${mood}`,
        label: mood.charAt(0).toUpperCase() + mood.slice(1),
      })
    })
    return badges
  }, [contextState])

  const removeFilterBadge = (badgeKey) => {
    const updated = { ...contextState }
    if (badgeKey === 'audience') {
      updated.audience = null
      setAudienceId('any')
    } else if (badgeKey === 'budget') {
      updated.budgetCap = null
      setBudgetId('any')
    } else if (badgeKey.startsWith('mood-')) {
      const moodName = badgeKey.replace('mood-', '')
      updated.moods = updated.moods.filter((m) => m !== moodName)
    }
    setContextState(updated)
  }

  const handleQuickAddBag = (e, item) => {
    e.preventDefault()
    e.stopPropagation()
    if (item.inStock === false) return

    const bottleSize = item.size || '100ml'
    addToCart(
      {
        ...item,
        size: bottleSize,
        selectedSize: item.selectedSize || bottleSize,
      },
      1
    )
    toast.success(`${item.name} (${bottleSize}) added to your bag`)
  }

  const buildWhatsAppLink = (item) => {
    const message = encodeURIComponent(
      `Hello Fay'sParfique, I'd like to inquire about ${item.name} (${item.size || '100ml'}) - ${formatNGN(item.price)}.`
    )
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`
  }

  const submitQuery = useCallback(
    (rawText) => {
      const text = String(rawText || '').trim()
      if (!text || isTyping) return

      const userMsg = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text,
        suggestions: [],
      }

      const nextContext = buildSearchContext(contextState, text)
      setContextState(nextContext)
      setMessages((prev) => [...prev, userMsg])
      setInput('')
      setMode('chat')
      setIsTyping(true)

      window.setTimeout(() => {
        const matches = curateFragrances(products, nextContext)

        const replyText =
          matches.length > 0
            ? `Here are curated matches${
                nextContext.budgetCap
                  ? ` under ${formatNGN(nextContext.budgetCap)}`
                  : ''
              }${
                nextContext.audience
                  ? ` (${
                      nextContext.audience === 'men'
                        ? 'For Him'
                        : nextContext.audience === 'women'
                          ? 'For Her'
                          : 'Unisex'
                    })`
                  : ''
              }:`
            : 'Explore our full fragrance catalog to browse all available bottles:'

        const followUps = []
        if (!nextContext.budgetCap) followUps.push('Under ₦65,000')
        if (!nextContext.moods.includes('sweet'))
          followUps.push('Something sweeter')
        if (!nextContext.moods.includes('fresh'))
          followUps.push('Fresh & clean instead')

        const botMsg = {
          id: `b-${Date.now() + 1}`,
          sender: 'concierge',
          text: replyText,
          suggestions: matches,
          followUps: followUps.slice(0, 3),
          searchTerm: nextContext.tokens.join(' ') || text,
        }

        setMessages((prev) => [...prev, botMsg])
        setIsTyping(false)
      }, 260)
    },
    [isTyping, products, contextState]
  )

  const handleGuidedMatch = () => {
    const aud = AUDIENCE_OPTIONS.find((a) => a.id === audienceId)
    const occ = OCCASION_OPTIONS.find((o) => o.id === occasionId)
    const vibe = VIBE_OPTIONS.find((v) => v.id === vibeId)
    const bud = BUDGET_OPTIONS.find((b) => b.id === budgetId)

    const summaryParts = [
      aud && aud.id !== 'any' ? aud.label : null,
      occ && occ.id !== 'any' ? occ.label : null,
      vibe && vibe.id !== 'any' ? vibe.label : null,
      bud && bud.id !== 'any' ? bud.label : null,
    ].filter(Boolean)

    const promptText =
      summaryParts.length > 0
        ? summaryParts.join(' · ')
        : 'Show me signature bestsellers'

    const nextContext = {
      budgetCap: bud?.cap || null,
      audience: aud?.value || null,
      moods: [
        ...(occ?.id === 'evening' ? ['evening'] : []),
        ...(occ?.id === 'daily' ? ['fresh'] : []),
        ...(occ?.id === 'statement' ? ['woody'] : []),
        ...(vibe?.id === 'sweet' ? ['sweet'] : []),
        ...(vibe?.id === 'fresh' ? ['fresh'] : []),
        ...(vibe?.id === 'woody' ? ['woody'] : []),
      ],
      excludedTerms: [],
      tokens: [...(occ?.keywords || []), ...(vibe?.keywords || [])],
      lastQuery: promptText,
    }

    setContextState(nextContext)
    setMode('chat')

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: promptText,
      suggestions: [],
    }

    setMessages((prev) => [...prev, userMsg])
    setIsTyping(true)

    window.setTimeout(() => {
      const matches = curateFragrances(products, nextContext)
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          sender: 'concierge',
          text: `Tailored around ${promptText.toLowerCase()}:`,
          suggestions: matches,
          followUps: [
            'Something sweeter',
            'Fresh & clean instead',
            'Reset filters',
          ],
          searchTerm: nextContext.tokens.join(' ') || '',
        },
      ])
      setIsTyping(false)
    }, 240)
  }

  const handleReset = () => {
    setMessages(INITIAL_MESSAGES)
    setContextState(INITIAL_CONTEXT)
    setAudienceId('any')
    setOccasionId('any')
    setVibeId('any')
    setBudgetId('any')
    setInput('')
    setIsTyping(false)
    setMode('chat')
  }

  return (
    <>
      {/* Gentle Purpose Callout Above Desktop Button */}
      <AnimatePresence>
        {showHint && !open && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-20 right-4 z-40 hidden items-center gap-2 rounded-xl border border-[#DFD5C3] bg-[#FCFBF8] px-3.5 py-2 text-[11px] text-[#4C463D] shadow-[0_12px_28px_-10px_rgba(23,21,18,0.22)] sm:bottom-24 sm:right-6 sm:flex"
          >
            <Sparkles size={12} className="shrink-0 text-[#9A7A48]" />
            <span>
              Need help picking a perfume? Ask by mood, note, or budget.
            </span>
            <button
              type="button"
              onClick={() => setShowHint(false)}
              aria-label="Dismiss tip"
              className="ml-1 rounded-full p-0.5 text-[#8A7D6B] hover:text-[#171512]"
            >
              <X size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Concierge Trigger */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onMouseEnter={() => setIsTriggerHovered(true)}
        onMouseLeave={() => setIsTriggerHovered(false)}
        onFocus={() => setIsTriggerHovered(true)}
        onBlur={() => setIsTriggerHovered(false)}
        aria-expanded={open}
        aria-label={open ? 'Close perfume finder' : 'Open perfume finder'}
        style={{
          backgroundColor: isTriggerHovered ? '#221F1A' : '#171512',
          borderColor: isTriggerHovered ? '#E8D5B2' : 'rgba(197, 164, 109, 0.7)',
          color: '#E8D5B2',
        }}
        className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2.5 rounded-full border px-4 py-3 text-[11px] font-semibold tracking-[0.06em] shadow-[0_14px_34px_-10px_rgba(23,21,18,0.55)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:bottom-6 sm:right-6"
      >
        {open ? (
          <X size={15} style={{ color: '#C5A46D' }} />
        ) : (
          <MessageCircleHeart size={16} style={{ color: '#C5A46D' }} />
        )}
        <span style={{ color: '#E8D5B2' }}>Find Your Scent</span>
        {!open && (
          <span
            style={{
              backgroundColor: 'rgba(197, 164, 109, 0.2)',
              color: '#E8D5B2',
            }}
            className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em]"
          >
            Guide
          </span>
        )}
      </button>

      {/* Boutique Concierge Panel */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Fay's Parfique Perfume Finder"
            initial={
              prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 bottom-20 z-50 flex max-h-[78vh] flex-col overflow-hidden rounded-2xl border border-[#DFD5C3] bg-[#F8F6F1] font-sans text-[#171512] shadow-[0_26px_64px_-16px_rgba(23,21,18,0.42)] sm:inset-x-auto sm:bottom-24 sm:right-6 sm:w-[432px] sm:max-h-[calc(100dvh-7.5rem)]"
          >
            {/* Header */}
            <div
              style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
              className="shrink-0 border-b border-[#2B261F] px-4 py-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    style={{
                      backgroundColor: '#221E18',
                      borderColor: 'rgba(197, 164, 109, 0.45)',
                      color: '#C5A46D',
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-full border"
                  >
                    <Sparkles size={15} />
                  </span>
                  <div>
                    <p
                      style={{ color: '#FCFBF8' }}
                      className="font-serif text-[18px] leading-none"
                    >
                      Perfume Finder
                    </p>
                    <p
                      style={{ color: '#C6B9A3' }}
                      className="mt-1 text-[9.5px] font-medium tracking-[0.06em]"
                    >
                      Curated by mood, notes, audience & budget
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset finder"
                    style={{ color: '#B6A992' }}
                    className="rounded-full p-2 transition-colors hover:bg-[#26221C] hover:text-[#FCFBF8]"
                  >
                    <RotateCcw size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close finder"
                    style={{ color: '#B6A992' }}
                    className="rounded-full p-2 transition-colors hover:bg-[#26221C] hover:text-[#FCFBF8]"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Mode Switcher */}
              <div
                style={{ backgroundColor: '#211D17' }}
                className="mt-3 grid grid-cols-2 gap-1 rounded-lg p-1"
              >
                <button
                  type="button"
                  onClick={() => setMode('chat')}
                  style={{
                    backgroundColor: mode === 'chat' ? '#C5A46D' : 'transparent',
                    color: mode === 'chat' ? '#171512' : '#C6B9A3',
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-md py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors"
                >
                  <MessageCircleHeart size={12} />
                  <span>Ask Stylist</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('finder')}
                  style={{
                    backgroundColor:
                      mode === 'finder' ? '#C5A46D' : 'transparent',
                    color: mode === 'finder' ? '#171512' : '#C6B9A3',
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-md py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors"
                >
                  <SlidersHorizontal size={12} />
                  <span>Guided Finder</span>
                </button>
              </div>
            </div>

            {mode === 'finder' ? (
              /* Guided Scent Finder */
              <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    01 · Who Is It For?
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {AUDIENCE_OPTIONS.map((opt) => {
                      const active = audienceId === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAudienceId(opt.id)}
                          style={{
                            backgroundColor: active ? '#171512' : '#FCFBF8',
                            borderColor: active ? '#171512' : '#E4DDD1',
                            color: active ? '#E8D5B2' : '#4C463D',
                          }}
                          className="flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[12px] transition-all"
                        >
                          <span className={active ? 'font-medium' : ''}>
                            {opt.label}
                          </span>
                          {active && <Check size={13} />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    02 · Occasion
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {OCCASION_OPTIONS.map((opt) => {
                      const active = occasionId === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setOccasionId(opt.id)}
                          style={{
                            backgroundColor: active ? '#171512' : '#FCFBF8',
                            borderColor: active ? '#171512' : '#E4DDD1',
                            color: active ? '#E8D5B2' : '#4C463D',
                          }}
                          className="flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[12px] transition-all"
                        >
                          <span className={active ? 'font-medium' : ''}>
                            {opt.label}
                          </span>
                          {active && <Check size={13} />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    03 · Scent Character
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {VIBE_OPTIONS.map((opt) => {
                      const active = vibeId === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setVibeId(opt.id)}
                          style={{
                            backgroundColor: active ? '#171512' : '#FCFBF8',
                            borderColor: active ? '#171512' : '#E4DDD1',
                            color: active ? '#E8D5B2' : '#4C463D',
                          }}
                          className="flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[12px] transition-all"
                        >
                          <span className={active ? 'font-medium' : ''}>
                            {opt.label}
                          </span>
                          {active && <Check size={13} />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    04 · Budget
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {BUDGET_OPTIONS.map((opt) => {
                      const active = budgetId === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setBudgetId(opt.id)}
                          style={{
                            backgroundColor: active ? '#171512' : '#FCFBF8',
                            borderColor: active ? '#171512' : '#E4DDD1',
                            color: active ? '#E8D5B2' : '#4C463D',
                          }}
                          className="flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[12px] tabular-nums transition-all"
                        >
                          <span className={active ? 'font-medium' : ''}>
                            {opt.label}
                          </span>
                          {active && <Check size={13} />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <DarkActionButton
                  onClick={handleGuidedMatch}
                  className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.18em]"
                >
                  <Sparkles size={14} />
                  <span>Reveal My Matches</span>
                </DarkActionButton>
              </div>
            ) : (
              <>
                {/* Quick Mood Prompts */}
                <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-[#EAE3D5] bg-[#FCFBF8] px-3.5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => submitQuery(prompt)}
                      className="shrink-0 rounded-full border border-[#E2D8C5] bg-[#F8F6F1] px-3 py-1 text-[10.5px] font-medium text-[#514A40] transition-colors hover:border-[#B18B50] hover:bg-[#171512] hover:text-[#E8D5B2]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {/* Active Context Chips */}
                {activeFilterBadges.length > 0 && (
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-[#EAE3D5] bg-[#FBF9F5] px-3.5 py-2">
                    {activeFilterBadges.map((badge) => (
                      <button
                        key={badge.key}
                        type="button"
                        onClick={() => removeFilterBadge(badge.key)}
                        style={{
                          backgroundColor: '#171512',
                          color: '#E8D5B2',
                        }}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em]"
                      >
                        <span>{badge.label}</span>
                        <X size={10} />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleReset}
                      className="ml-auto inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#7D715E] hover:text-[#171512]"
                    >
                      <Trash2 size={10} />
                      <span>Clear</span>
                    </button>
                  </div>
                )}

                {/* Conversation Thread */}
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3.5 py-4">
                  {messages.map((msg, idx) => {
                    const isUser = msg.sender === 'user'
                    const isLast = idx === messages.length - 1
                    return (
                      <div
                        key={msg.id}
                        ref={isLast ? latestMsgRef : null}
                        className={`flex flex-col ${
                          isUser ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          style={
                            isUser
                              ? { backgroundColor: '#171512', color: '#FCFBF8' }
                              : undefined
                          }
                          className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                            isUser
                              ? ''
                              : 'border border-[#E6DEC8] bg-[#FCFBF8] text-[#26221C] shadow-2xs'
                          }`}
                        >
                          {msg.text}
                        </div>

                        {!isUser && msg.suggestions?.length > 0 && (
                          <div className="mt-2.5 w-full space-y-2">
                            {msg.suggestions.map(
                              ({ product: item, reason, noteSnippet }) => {
                                const productPath = item.slug
                                  ? `/product/${item.id}/${item.slug}`
                                  : `/product/${item.id}`
                                const soldOut = item.inStock === false
                                const bottleSize = item.size || '100ml'

                                return (
                                  <div
                                    key={item.id}
                                    className="rounded-xl border border-[#E6DEC8] bg-[#FCFBF8] p-2.5 shadow-2xs transition-all hover:border-[#B18B50]"
                                  >
                                    <Link
                                      to={productPath}
                                      onClick={() => setOpen(false)}
                                      className="group flex items-center gap-3"
                                    >
                                      <div className="h-14 w-11 shrink-0 overflow-hidden rounded-md border border-[#EAE3D5] bg-[#EFECE6]">
                                        {item.image ? (
                                          <img
                                            src={item.image}
                                            alt={item.name}
                                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                          />
                                        ) : (
                                          <div className="flex h-full w-full items-center justify-center font-serif text-xs text-[#9A7A48]">
                                            FP
                                          </div>
                                        )}
                                      </div>

                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                          <span className="truncate text-[9px] font-semibold uppercase tracking-[0.18em] text-[#9A7A48]">
                                            {reason}
                                          </span>
                                          {soldOut && (
                                            <span className="rounded-xs bg-[#171512]/10 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-[#6E665B]">
                                              Sold Out
                                            </span>
                                          )}
                                        </div>

                                        <p className="mt-0.5 truncate font-serif text-[15px] text-[#171512] group-hover:text-[#9A7A48]">
                                          {item.name}
                                        </p>

                                        <p className="mt-0.5 truncate text-[10.5px] text-[#7D715E]">
                                          {[noteSnippet, bottleSize]
                                            .filter(Boolean)
                                            .join(' · ')}
                                        </p>
                                      </div>

                                      <div className="flex shrink-0 items-center gap-1.5">
                                        <span className="text-[12px] font-semibold tabular-nums text-[#171512]">
                                          {formatNGN(item.price)}
                                        </span>
                                        <ArrowUpRight
                                          size={14}
                                          className="text-[#9A7A48] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                        />
                                      </div>
                                    </Link>

                                    {/* Quick Bag & WhatsApp Actions */}
                                    <div className="mt-2 flex items-center justify-end gap-1.5 border-t border-[#F0EAE0] pt-2">
                                      <button
                                        type="button"
                                        disabled={soldOut}
                                        onClick={(e) =>
                                          handleQuickAddBag(e, item)
                                        }
                                        style={
                                          soldOut
                                            ? undefined
                                            : {
                                                backgroundColor: '#171512',
                                                color: '#E8D5B2',
                                              }
                                        }
                                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-[#E5E0D6] disabled:text-[#7D7468]"
                                      >
                                        <ShoppingBag size={11} />
                                        <span>
                                          {soldOut ? 'Sold Out' : 'Add Bag'}
                                        </span>
                                      </button>

                                      <a
                                        href={buildWhatsAppLink(item)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 rounded-md border border-[#DFD5C3] bg-[#F8F6F1] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#4C463D] transition-colors hover:border-[#B18B50] hover:text-[#171512]"
                                      >
                                        <MessageCircle size={11} />
                                        <span>WhatsApp</span>
                                      </a>
                                    </div>
                                  </div>
                                )
                              }
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              {msg.followUps?.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {msg.followUps.map((chip) => (
                                    <button
                                      key={chip}
                                      type="button"
                                      onClick={() =>
                                        chip === 'Reset filters'
                                          ? handleReset()
                                          : submitQuery(chip)
                                      }
                                      className="rounded-full border border-[#E2D8C5] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[#5C5347] transition-colors hover:border-[#B18B50] hover:bg-[#171512] hover:text-[#E8D5B2]"
                                    >
                                      {chip}
                                    </button>
                                  ))}
                                </div>
                              )}

                              <Link
                                to={`/shop${
                                  msg.searchTerm
                                    ? `?search=${encodeURIComponent(msg.searchTerm)}`
                                    : ''
                                }`}
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48] hover:text-[#171512]"
                              >
                                <span>Full Shop</span>
                                <ArrowUpRight size={12} />
                              </Link>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}

                  {isTyping && (
                    <div
                      ref={latestMsgRef}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DEC8] bg-[#FCFBF8] px-3.5 py-2 text-[11px] text-[#7D715E]"
                    >
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#B18B50]" />
                      <span>Selecting bottles...</span>
                    </div>
                  )}
                </div>

                {/* Composer */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    submitQuery(input)
                  }}
                  className="flex shrink-0 items-center gap-2 border-t border-[#E6DEC8] bg-[#FCFBF8] p-3"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Vanilla, woody, office, under ₦65k..."
                    aria-label="Describe the perfume you want"
                    className="min-w-0 flex-1 rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2.5 text-[16px] text-[#171512] outline-none transition-colors placeholder:text-[#968D80] focus:border-[#B18B50] sm:text-[13px]"
                  />

                  <DarkActionButton
                    type="submit"
                    disabled={!input.trim() || isTyping}
                    ariaLabel="Send message"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                  >
                    <Send size={15} />
                  </DarkActionButton>
                </form>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </>
  )
}