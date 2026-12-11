import { useState, useEffect, useRef, useCallback } from 'react'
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
} from 'lucide-react'

import { formatPrice } from '../utils/formatPrice'

const API_BASE = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'

const QUICK_PROMPTS = [
  'Warm & sweet for date night',
  'Fresh & citrusy for work',
  'Rich oud or woody trail',
  'Under ₦30,000',
]

const OCCASION_OPTIONS = [
  { id: 'any', label: 'Anytime', keywords: [] },
  { id: 'evening', label: 'Evening & Date', keywords: ['evening', 'night', 'date', 'party', 'warm', 'spicy'] },
  { id: 'daily', label: 'Daily & Office', keywords: ['fresh', 'citrus', 'clean', 'office', 'daily', 'day'] },
  { id: 'statement', label: 'Bold Statement', keywords: ['oud', 'wood', 'amber', 'bold', 'rich', 'musk'] },
]

const VIBE_OPTIONS = [
  { id: 'any', label: 'Any Vibe', keywords: [] },
  { id: 'sweet', label: 'Sweet & Gourmand', keywords: ['sweet', 'vanilla', 'caramel', 'praline', 'dates', 'fruity'] },
  { id: 'fresh', label: 'Fresh & Citrus', keywords: ['fresh', 'citrus', 'bergamot', 'apple', 'pear', 'clean'] },
  { id: 'woody', label: 'Woody & Spicy', keywords: ['wood', 'oud', 'cinnamon', 'nutmeg', 'musk', 'amber', 'spicy'] },
]

const BUDGET_OPTIONS = [
  { id: 'any', label: 'Any Budget', cap: null },
  { id: '20k', label: 'Up to ₦20k', cap: 20000 },
  { id: '35k', label: 'Up to ₦35k', cap: 35000 },
  { id: '50k', label: 'Up to ₦50k', cap: 50000 },
]

const INITIAL_MESSAGES = [
  {
    id: 'welcome',
    sender: 'concierge',
    text: "Tell me the occasion, scent notes you love, or your budget in Naira—or switch to Guided Finder for a quick 3-step perfume match.",
    suggestions: [],
    followUps: [
      'Something sweeter',
      'Fresh & clean instead',
      'Under ₦25,000',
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

function buildSearchContext(prevContext, rawQuery) {
  const lower = rawQuery.toLowerCase().trim()
  const extractedBudget = extractBudgetNaira(lower)

  let budgetCap = extractedBudget !== null ? extractedBudget : prevContext.budgetCap
  if (lower.includes('any budget') || lower.includes('no budget')) {
    budgetCap = null
  } else if (lower.includes('cheaper') || lower.includes('more affordable')) {
    budgetCap = budgetCap ? Math.max(10000, Math.round((budgetCap * 0.75) / 5000) * 5000) : 30000
  }

  const moodGroups = {
    evening: ['night', 'date', 'evening', 'party', 'winter', 'cozy', 'warm', 'spicy'],
    fresh: ['fresh', 'citrus', 'clean', 'office', 'day', 'daily', 'summer', 'bergamot', 'light'],
    sweet: ['sweet', 'vanilla', 'caramel', 'gourmand', 'praline', 'dates', 'fruity', 'apple', 'peach'],
    woody: ['oud', 'wood', 'woody', 'amber', 'musk', 'sandalwood', 'incense', 'bourbon', 'cinnamon'],
  }

  const activeMoods = new Set(prevContext.moods)

  if (lower.includes('instead') || lower.includes('different') || lower.includes('not ')) {
    Object.entries(moodGroups).forEach(([group, words]) => {
      if (words.some((w) => lower.includes(w))) {
        activeMoods.clear()
        activeMoods.add(group)
      }
    })
  } else {
    Object.entries(moodGroups).forEach(([group, words]) => {
      if (words.some((w) => lower.includes(w))) {
        activeMoods.add(group)
      }
    })
  }

  const stopWords = new Set([
    'under', 'below', 'budget', 'scent', 'perfume', 'fragrance', 'for', 'with',
    'and', 'the', 'me', 'something', 'more', 'less', 'instead', 'around', 'max',
    'up', 'to', 'any', 'vibe', 'occasion', 'please', 'find', 'show', 'want',
  ])

  const queryTokens = lower
    .replace(/₦/g, ' ')
    .split(/[^a-z0-9&]+/)
    .filter((t) => t && t.length > 1 && !stopWords.has(t) && !/^\d+k?$/.test(t))

  return {
    budgetCap,
    moods: Array.from(activeMoods),
    tokens: queryTokens.length ? queryTokens : prevContext.tokens,
    lastQuery: rawQuery,
  }
}

function curateFragrances(products, context) {
  const { budgetCap, moods, tokens } = context
  const moodKeywords = {
    evening: ['night', 'date', 'evening', 'party', 'winter', 'cozy', 'bold', 'warm', 'spicy'],
    fresh: ['fresh', 'citrus', 'clean', 'office', 'day', 'daily', 'summer', 'bergamot', 'light'],
    sweet: ['sweet', 'vanilla', 'caramel', 'gourmand', 'praline', 'dates', 'fruity', 'apple', 'peach'],
    woody: ['oud', 'wood', 'woody', 'amber', 'musk', 'sandalwood', 'incense', 'smoky', 'bourbon', 'cinnamon'],
  }

  const expandedMoodTerms = moods.flatMap((m) => moodKeywords[m] || [])

  const scored = products
    .filter((p) => p && p.name)
    .map((product) => {
      const price = Number(product.price) || 0
      const withinBudget = budgetCap ? price <= budgetCap : true

      const name = String(product.name || '').toLowerCase()
      const brand = String(product.brand || '').toLowerCase()
      const family = String(product.scentFamily || product.fragranceFamily || '').toLowerCase()
      const category = String(product.category || '').toLowerCase()
      const categoriesArr = Array.isArray(product.categories)
        ? product.categories.join(' ').toLowerCase()
        : ''
      const desc = String(product.description || '').toLowerCase()
      const notes = Array.isArray(product.notes) ? product.notes : []
      const notesLower = notes.join(' ').toLowerCase()
      const blob = `${name} ${brand} ${family} ${category} ${categoriesArr} ${notesLower} ${desc}`

      let score = 0
      const reasons = []

      if (budgetCap) {
        if (withinBudget) {
          score += 16
          reasons.push(`Within ${formatPrice(budgetCap)}`)
        } else {
          score -= 18
        }
      }

      const tokenHits = tokens.filter((t) => blob.includes(t))
      if (tokenHits.length > 0) {
        score += tokenHits.length * 24
        if (name.includes(tokenHits[0])) score += 20
        if (brand.includes(tokenHits[0])) score += 15
        if (notesLower.includes(tokenHits[0])) {
          reasons.push(`${tokenHits[0]} note`)
        }
      }

      const matchedMoods = moods.filter((m) =>
        (moodKeywords[m] || []).some((word) => blob.includes(word))
      )
      if (matchedMoods.length > 0) {
        score += matchedMoods.length * 16
        reasons.push(matchedMoods.join(' & '))
      }

      if (expandedMoodTerms.some((term) => family.includes(term))) {
        score += 12
      }

      if (product.inStock !== false) {
        score += 5
      } else {
        score -= 6
      }

      if (product.bestseller || product.isNew) {
        score += 3
      }

      const noteSnippet = notes.slice(0, 3).join(', ')

      return {
        product,
        score,
        withinBudget,
        reason: reasons.slice(0, 2).join(' · ') || product.scentFamily || 'Signature blend',
        noteSnippet,
      }
    })

  const ranked = scored
    .filter((entry) => entry.score > 0 && (budgetCap ? entry.withinBudget : true))
    .sort((a, b) => b.score - a.score)

  if (ranked.length > 0) {
    return ranked.slice(0, 3)
  }

  const budgetFiltered = budgetCap
    ? scored.filter((entry) => entry.withinBudget)
    : scored

  return (budgetFiltered.length ? budgetFiltered : scored)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
}

export default function PerfumeConcierge() {
  const prefersReducedMotion = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [showHint, setShowHint] = useState(true)
  const [mode, setMode] = useState('chat') // 'chat' | 'finder'
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState(INITIAL_MESSAGES)
  const [products, setProducts] = useState([])
  const [isTyping, setIsTyping] = useState(false)

  // Guided Finder state
  const [occasionId, setOccasionId] = useState('any')
  const [vibeId, setVibeId] = useState('any')
  const [budgetId, setBudgetId] = useState('any')

  const [contextState, setContextState] = useState({
    budgetCap: null,
    moods: [],
    tokens: [],
    lastQuery: '',
  })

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
    const timer = setTimeout(() => setShowHint(false), 9000)
    return () => clearTimeout(timer)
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
    latestMsgRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, isTyping, open])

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

      setTimeout(() => {
        const matches = curateFragrances(products, nextContext)

        const replyText =
          matches.length > 0
            ? `Here are curated matches${
                nextContext.budgetCap ? ` under ${formatPrice(nextContext.budgetCap)}` : ''
              }:`
            : 'Explore our full fragrance catalog to browse all available bottles:'

        const followUps = []
        if (!nextContext.budgetCap) followUps.push('Under ₦35,000')
        if (!nextContext.moods.includes('sweet')) followUps.push('Something sweeter')
        if (!nextContext.moods.includes('fresh')) followUps.push('Fresh & clean instead')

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
    const occ = OCCASION_OPTIONS.find((o) => o.id === occasionId)
    const vibe = VIBE_OPTIONS.find((v) => v.id === vibeId)
    const bud = BUDGET_OPTIONS.find((b) => b.id === budgetId)

    const summaryParts = [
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
      moods: [
        ...(occ?.id === 'evening' ? ['evening'] : []),
        ...(occ?.id === 'daily' ? ['fresh'] : []),
        ...(occ?.id === 'statement' ? ['woody'] : []),
        ...(vibe?.id === 'sweet' ? ['sweet'] : []),
        ...(vibe?.id === 'fresh' ? ['fresh'] : []),
        ...(vibe?.id === 'woody' ? ['woody'] : []),
      ],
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

    setTimeout(() => {
      const matches = curateFragrances(products, nextContext)
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          sender: 'concierge',
          text: `Tailored around ${promptText.toLowerCase()}:`,
          suggestions: matches,
          followUps: ['Something sweeter', 'Fresh & clean instead', 'Reset filters'],
          searchTerm: nextContext.tokens.join(' ') || '',
        },
      ])
      setIsTyping(false)
    }, 240)
  }

  const handleReset = () => {
    setMessages(INITIAL_MESSAGES)
    setContextState({ budgetCap: null, moods: [], tokens: [], lastQuery: '' })
    setOccasionId('any')
    setVibeId('any')
    setBudgetId('any')
    setInput('')
    setIsTyping(false)
    setMode('chat')
  }

  return (
    <>
      {/* Gentle Purpose Callout Above Right Button */}
      <AnimatePresence>
        {showHint && !open && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-19 right-4 z-40 hidden items-center gap-2 rounded-xl border border-[#DFD5C3] bg-[#FCFBF8] px-3.5 py-2 text-[11px] text-[#4C463D] shadow-[0_12px_28px_-10px_rgba(23,21,18,0.22)] sm:bottom-21 sm:right-6 sm:flex"
          >
            <Sparkles size={12} className="shrink-0 text-[#9A7A48]" />
            <span>Need help picking a perfume? Ask by mood, note, or budget.</span>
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

      {/* Right-Aligned Floating Concierge Trigger */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close perfume finder' : 'Open perfume finder'}
        className="fixed bottom-5 right-4 z-40 inline-flex items-center gap-2.5 rounded-full border border-[#C5A46D]/70 bg-[#171512] px-4 py-3 text-[11px] font-semibold tracking-[0.06em] text-[#E8D5B2] shadow-[0_14px_34px_-10px_rgba(23,21,18,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E8D5B2] hover:bg-[#221F1A] active:scale-[0.98] sm:bottom-6 sm:right-6"
      >
        {open ? (
          <X size={15} className="text-[#C5A46D]" />
        ) : (
          <MessageCircleHeart size={16} className="text-[#C5A46D]" />
        )}
        <span>Find Your Scent</span>
        {!open && (
          <span className="rounded-full bg-[#C5A46D]/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#E8D5B2]">
            Guide
          </span>
        )}
      </button>

      {/* Right-Aligned Boutique Concierge Panel */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Fay's Parfique Perfume Finder"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 bottom-20 z-50 flex max-h-[78vh] flex-col overflow-hidden rounded-2xl border border-[#DFD5C3] bg-[#F8F6F1] font-sans text-[#171512] shadow-[0_26px_64px_-16px_rgba(23,21,18,0.42)] sm:inset-x-auto sm:bottom-22 sm:right-6 sm:w-[416px] sm:max-h-[610px]"
          >
            {/* Header */}
            <div className="border-b border-[#2B261F] bg-[#171512] px-4 py-3.5 text-[#E8D5B2]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#C5A46D]/45 bg-[#221E18] text-[#C5A46D]">
                    <Sparkles size={15} />
                  </span>
                  <div>
                    <p className="font-serif text-[18px] leading-none text-[#FCFBF8]">
                      Perfume Finder
                    </p>
                    <p className="mt-1 text-[9.5px] font-medium tracking-[0.06em] text-[#C6B9A3]">
                      Get recommendations by mood, notes & budget
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset finder"
                    className="rounded-full p-2 text-[#B6A992] transition-colors hover:bg-[#26221C] hover:text-[#FCFBF8]"
                  >
                    <RotateCcw size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close finder"
                    className="rounded-full p-2 text-[#B6A992] transition-colors hover:bg-[#26221C] hover:text-[#FCFBF8]"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Mode Switcher */}
              <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-[#211D17] p-1">
                <button
                  type="button"
                  onClick={() => setMode('chat')}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors ${
                    mode === 'chat'
                      ? 'bg-[#C5A46D] text-[#171512]'
                      : 'text-[#C6B9A3] hover:text-[#FCFBF8]'
                  }`}
                >
                  <MessageCircleHeart size={12} />
                  <span>Ask Stylist</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('finder')}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors ${
                    mode === 'finder'
                      ? 'bg-[#C5A46D] text-[#171512]'
                      : 'text-[#C6B9A3] hover:text-[#FCFBF8]'
                  }`}
                >
                  <SlidersHorizontal size={12} />
                  <span>Guided Finder</span>
                </button>
              </div>
            </div>

            {mode === 'finder' ? (
              /* 3-Step Guided Scent Finder */
              <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    01 · Occasion
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {OCCASION_OPTIONS.map((opt) => {
                      const active = occasionId === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setOccasionId(opt.id)}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[12px] transition-all ${
                            active
                              ? 'border-[#171512] bg-[#171512] font-medium text-[#E8D5B2]'
                              : 'border-[#E4DDD1] bg-[#FCFBF8] text-[#4C463D] hover:border-[#B18B50]'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <Check size={13} />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    02 · Scent Character
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {VIBE_OPTIONS.map((opt) => {
                      const active = vibeId === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setVibeId(opt.id)}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[12px] transition-all ${
                            active
                              ? 'border-[#171512] bg-[#171512] font-medium text-[#E8D5B2]'
                              : 'border-[#E4DDD1] bg-[#FCFBF8] text-[#4C463D] hover:border-[#B18B50]'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <Check size={13} />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    03 · Budget
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {BUDGET_OPTIONS.map((opt) => {
                      const active = budgetId === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setBudgetId(opt.id)}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[12px] tabular-nums transition-all ${
                            active
                              ? 'border-[#171512] bg-[#171512] font-medium text-[#E8D5B2]'
                              : 'border-[#E4DDD1] bg-[#FCFBF8] text-[#4C463D] hover:border-[#B18B50]'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <Check size={13} />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGuidedMatch}
                  className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#171512] px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#E8D5B2] transition-colors hover:bg-[#B18B50] hover:text-[#171512]"
                >
                  <Sparkles size={14} />
                  <span>Reveal My Matches</span>
                </button>
              </div>
            ) : (
              <>
                {/* Quick Mood Prompts */}
                <div className="flex gap-1.5 overflow-x-auto border-b border-[#EAE3D5] bg-[#FCFBF8] px-3.5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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

                {/* Conversation Thread */}
                <div className="flex-1 space-y-4 overflow-y-auto px-3.5 py-4">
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
                          className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                            isUser
                              ? 'bg-[#171512] text-[#FCFBF8]'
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

                                return (
                                  <Link
                                    key={item.id}
                                    to={productPath}
                                    onClick={() => setOpen(false)}
                                    className="group flex items-center gap-3 rounded-xl border border-[#E6DEC8] bg-[#FCFBF8] p-2.5 shadow-2xs transition-all hover:border-[#B18B50] hover:bg-white"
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
                                        {[noteSnippet, item.size || '100ml']
                                          .filter(Boolean)
                                          .join(' · ')}
                                      </p>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-1.5">
                                      <span className="text-[12px] font-semibold tabular-nums text-[#171512]">
                                        {formatPrice(item.price)}
                                      </span>
                                      <ArrowUpRight
                                        size={14}
                                        className="text-[#9A7A48] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                      />
                                    </div>
                                  </Link>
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
                  className="flex items-center gap-2 border-t border-[#E6DEC8] bg-[#FCFBF8] p-3"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Vanilla, woody, office, under ₦35k..."
                    aria-label="Describe the perfume you want"
                    className="min-w-0 flex-1 rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2.5 text-[16px] text-[#171512] outline-none transition-colors placeholder:text-[#968D80] focus:border-[#B18B50] sm:text-[13px]"
                  />

                  <button
                    type="submit"
                    disabled={!input.trim() || isTyping}
                    aria-label="Send message"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#171512] text-[#E8D5B2] transition-colors hover:bg-[#B18B50] hover:text-[#171512] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Send size={15} />
                  </button>
                </form>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </>
  )
}