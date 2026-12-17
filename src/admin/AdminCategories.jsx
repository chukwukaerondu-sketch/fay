
import { useMemo, useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Users,
  Sparkles,
  Tag,
  Package,
  Check,
  RotateCcw,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAdminAuth } from '../context/AdminAuthContext'

const API_URL = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'

const CATEGORY_TYPES = ['Product Type', 'Audience', 'Fragrance']

const AUDIENCE_SLUGS = new Set([
  'for-her',
  'for-him',
  'unisex',
  'kids',
  'vip',
])

const toSlug = (value = '') =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')

// Audience slugs take priority over the API's stored type.
// This fixes For Her, For Him and Unisex being displayed
// incorrectly as Product Type.
const normalizeType = (value, slug) => {
  const normalizedSlug = toSlug(slug)
  const type = String(value || '').trim()

  if (AUDIENCE_SLUGS.has(normalizedSlug)) {
    return 'Audience'
  }

  if (CATEGORY_TYPES.includes(type)) {
    return type
  }

  return 'Product Type'
}

const normalizeCategory = (
  item,
  index = 0,
  fallbackType = 'Product Type'
) => {
  const isString = typeof item === 'string'

  const name = isString
    ? item
    : item?.name || `Category ${index + 1}`

  const slug = toSlug(
    !isString && item?.slug
      ? item.slug
      : name
  )

  // Preserve the actual type returned by WordPress.
  // The displayed type may differ because of audience slug detection.
  const apiType = !isString
    ? String(item?.type || fallbackType).trim()
    : fallbackType

  const type = normalizeType(apiType, slug)

  return {
    id:
      !isString && item?.id != null
        ? item.id
        : `${type}-${slug || index}`,

    name: String(name),
    slug,
    type,

    // Used when making requests to the backend.
    apiType: apiType || type,

    description:
      !isString && typeof item?.description === 'string'
        ? item.description
        : '',

    active: isString
      ? true
      : item?.active !== false,

    apiCount:
      !isString && item?.count != null &&
      Number.isFinite(Number(item.count))
        ? Number(item.count)
        : null,
  }
}

// WordPress category IDs are unique across the category list.
const categoryKey = (category) => String(category.id)

const parseResponse = async (response) => {
  const responseText = await response.text()

  let result = {}

  try {
    result = responseText
      ? JSON.parse(responseText)
      : {}
  } catch {
    result = {
      message: responseText || 'Invalid server response.',
    }
  }

  const serverMessage =
    typeof result?.message === 'string'
      ? result.message
      : result?.message?.message ||
        result?.data?.message ||
        result?.error ||
        ''

  if (
    !response.ok ||
    result?.success === false
  ) {
    const error = new Error(
      serverMessage ||
      `Request failed (${response.status}).`
    )

    error.status = response.status
    error.data = result

    throw error
  }

  return result
}

async function categoryApiRequest(endpoint, token, options = {}) {
  const headers = {
    Accept: 'application/json',

    ...(options.body
      ? { 'Content-Type': 'application/json' }
      : {}),

    ...(token
      ? { Authorization: `Bearer ${token}` }
      : {}),

    ...options.headers,
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
    cache: 'no-store',
  })

  return parseResponse(response)
}

const extractData = (result) => result?.data ?? result

const extractCategoryList = (result) => {
  const data = extractData(result)

  return Array.isArray(data?.categories)
    ? data.categories
    : []
}

const extractProducts = (result) => {
  const data = extractData(result)

  return Array.isArray(data?.products)
    ? data.products
    : []
}

const emptyForm = {
  name: '',
  type: 'Product Type',
  description: '',
  active: true,
}

function AdminCategories() {
  const prefersReducedMotion = useReducedMotion()

  const { admin, token, logout } = useAdminAuth()

  const authToken = token || admin?.token || ''

  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])

  const [loadingCategories, setLoadingCategories] = useState(true)
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [savingCategory, setSavingCategory] = useState(false)

  const [loadingError, setLoadingError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const [form, setForm] = useState(emptyForm)

  const [isAddHovered, setIsAddHovered] = useState(false)
  const [isSaveHovered, setIsSaveHovered] = useState(false)

  const handleApiError = useCallback(
    async (error, showToast = true) => {
      if (
        error?.status === 401 &&
        typeof logout === 'function'
      ) {
        try {
          await logout()
        } catch {
          // The session is already invalid.
        }
      }

      const message =
        error?.status === 403
          ? 'You do not have permission to perform this action.'
          : error?.status === 401
            ? 'Your admin session has expired. Please sign in again.'
            : error?.message ||
              'Unable to complete category request.'

      if (showToast) {
        toast.error(message)
      }

      return message
    },
    [logout]
  )

  const refreshCategories = useCallback(async () => {
    const result = await categoryApiRequest(
      '/categories',
      authToken
    )

    const normalized = extractCategoryList(result).map(
      (item, index) =>
        normalizeCategory(
          item,
          index,
          item?.type || 'Product Type'
        )
    )

    setCategories(normalized)

    return normalized
  }, [authToken])

  // Load categories and products.
  useEffect(() => {
    if (!authToken) {
      setLoadingCategories(false)
      setLoadingProducts(false)

      setLoadingError(
        'Your admin session is missing. Please sign in again.'
      )

      return
    }

    let cancelled = false

    const loadData = async () => {
      setLoadingCategories(true)
      setLoadingProducts(true)
      setLoadingError('')

      try {
        const categoryResult = await categoryApiRequest(
          '/categories',
          authToken
        )

        if (cancelled) return

        const normalized = extractCategoryList(
          categoryResult
        ).map((item, index) =>
          normalizeCategory(
            item,
            index,
            item?.type || 'Product Type'
          )
        )

        setCategories(normalized)

        try {
          const productResult = await categoryApiRequest(
            '/products?include_drafts=1',
            authToken
          )

          if (!cancelled) {
            setProducts(extractProducts(productResult))
          }
        } catch (error) {
          if (!cancelled) {
            setProducts([])

            toast.error(
              `Product counts could not be loaded: ${error.message}`
            )
          }
        }
      } catch (error) {
        if (!cancelled) {
          const message = await handleApiError(error)

          setLoadingError(message)
        }
      } finally {
        if (!cancelled) {
          setLoadingCategories(false)
          setLoadingProducts(false)
        }
      }
    }

    loadData()

    return () => {
      cancelled = true
    }
  }, [authToken, handleApiError])

  const closeModal = useCallback(() => {
    if (savingCategory) return

    setModalOpen(false)
    setEditingCategory(null)
    setForm({ ...emptyForm })
  }, [savingCategory])

  // Escape key closes the active modal.
  useEffect(() => {
    if (!modalOpen && !deleteTarget) return

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape' || savingCategory) return

      if (modalOpen) {
        closeModal()
      }

      if (deleteTarget) {
        setDeleteTarget(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [
    modalOpen,
    deleteTarget,
    savingCategory,
    closeModal,
  ])

  // Calculate product counts.
  const getProductCount = useCallback(
    (category) => {
      if (category.type === 'Fragrance') {
        const family = String(category.name)
          .trim()
          .toLowerCase()

        return products.filter((product) => {
          const productFamily = String(
            product?.scentFamily ||
            product?.scent_family ||
            ''
          )
            .trim()
            .toLowerCase()

          return productFamily === family
        }).length
      }

      if (typeof category.apiCount === 'number') {
        return category.apiCount
      }

      const targetSlug = toSlug(
        category.slug || category.name
      )

      return products.filter((product) => {
        const productCats = Array.isArray(product?.categories)
          ? product.categories.map((item) =>
              toSlug(
                typeof item === 'string'
                  ? item
                  : item?.slug || item?.name || ''
              )
            )
          : []

        const categorySlug = toSlug(
          product?.category_slug ||
          product?.category ||
          ''
        )

        return (
          categorySlug === targetSlug ||
          productCats.includes(targetSlug)
        )
      }).length
    },
    [products]
  )

  // Statistics.
  const productTypeCount = useMemo(
    () =>
      categories.filter(
        (item) => item.type === 'Product Type'
      ).length,
    [categories]
  )

  const audienceCount = useMemo(
    () =>
      categories.filter(
        (item) => item.type === 'Audience'
      ).length,
    [categories]
  )

  const fragranceCount = useMemo(
    () =>
      categories.filter(
        (item) => item.type === 'Fragrance'
      ).length,
    [categories]
  )

  // Search and filtering.
  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase()

    return categories.filter((category) => {
      const matchesSearch =
        !query ||
        category.name.toLowerCase().includes(query) ||
        category.slug.toLowerCase().includes(query) ||
        category.description.toLowerCase().includes(query)

      return (
        matchesSearch &&
        (filter === 'All' || category.type === filter)
      )
    })
  }, [categories, search, filter])

  // Open create modal.
  const openCreateModal = () => {
    setEditingCategory(null)
    setForm({ ...emptyForm })
    setModalOpen(true)
  }

  // Open edit modal.
  const openEditModal = (category) => {
    setEditingCategory(category)

    setForm({
      name: category.name,
      type: category.type,
      description: category.description,
      active: category.active,
    })

    setModalOpen(true)
  }

  // Create or update category.
  const handleSubmit = async (event) => {
    event.preventDefault()

    const name = form.name.trim()

    if (!name) {
      toast.error('Please enter a category name.')
      return
    }

    if (!CATEGORY_TYPES.includes(form.type)) {
      toast.error('Please select a valid category type.')
      return
    }

    const slug = toSlug(name)

    if (!slug) {
      toast.error('Please enter a valid category name.')
      return
    }

    const duplicate = categories.some((category) => {
      const sameSlug = category.slug === slug
      const sameType = category.type === form.type

      const sameRecord = editingCategory
        ? categoryKey(category) === categoryKey(editingCategory)
        : false

      return sameSlug && sameType && !sameRecord
    })

    if (duplicate) {
      toast.error(
        'This category already exists under the selected type.'
      )
      return
    }

    if (!authToken) {
      toast.error(
        'Your admin session is missing. Please sign in again.'
      )
      return
    }

    setSavingCategory(true)

    try {
      const payload = {
        name,
        slug,
        type: form.type,
        description: form.description.trim(),
        active: Boolean(form.active),
      }

      const endpoint = editingCategory
        ? `/categories/${encodeURIComponent(editingCategory.id)}`
        : '/categories'

      const result = await categoryApiRequest(
        endpoint,
        authToken,
        {
          method: editingCategory ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        }
      )

      const saved = extractData(result)?.category

      if (saved) {
        const normalized = normalizeCategory(
          {
            ...saved,
            name: saved.name || name,
            slug: saved.slug || slug,
            type: saved.type || form.type,
            description:
              saved.description ?? payload.description,
            active: saved.active ?? payload.active,
          },
          0,
          form.type
        )

        setCategories((current) => {
          if (!editingCategory) {
            return [
              ...current.filter(
                (item) =>
                  categoryKey(item) !==
                  categoryKey(normalized)
              ),
              normalized,
            ]
          }

          return current.map((item) =>
            categoryKey(item) ===
            categoryKey(editingCategory)
              ? normalized
              : item
          )
        })
      } else {
        await refreshCategories()
      }

      toast.success(
        editingCategory
          ? `Updated "${name}".`
          : `Created "${name}".`
      )

      setModalOpen(false)
      setEditingCategory(null)
      setForm({ ...emptyForm })
    } catch (error) {
      await handleApiError(error)
    } finally {
      setSavingCategory(false)
    }
  }

  // Delete category.
  const handleDelete = async () => {
    if (!deleteTarget || !authToken || savingCategory) {
      return
    }

    const target = deleteTarget

    setSavingCategory(true)

    try {
      // Use the original API type rather than the
      // frontend's inferred display type.
      const backendType = target.apiType || target.type

      await categoryApiRequest(
        `/categories/${encodeURIComponent(target.id)}?type=${encodeURIComponent(backendType)}`,
        authToken,
        {
          method: 'DELETE',
        }
      )

      setCategories((current) =>
        current.filter(
          (category) =>
            categoryKey(category) !== categoryKey(target)
        )
      )

      setDeleteTarget(null)

      toast.success(`Deleted "${target.name}".`)
    } catch (error) {
      await handleApiError(error)
    } finally {
      setSavingCategory(false)
    }
  }

  // Activate or deactivate category.
  const toggleStatus = async (category) => {
    if (!authToken || savingCategory) return

    const nextActive = !category.active

    setSavingCategory(true)

    try {
      // Keep the backend's original type for this request.
      const backendType = category.apiType || category.type

      const result = await categoryApiRequest(
        `/categories/${encodeURIComponent(category.id)}`,
        authToken,
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: category.name,
            type: backendType,
            description: category.description,
            active: nextActive,
          }),
        }
      )

      const saved = extractData(result)?.category

      setCategories((current) =>
        current.map((item) => {
          if (
            categoryKey(item) !== categoryKey(category)
          ) {
            return item
          }

          return normalizeCategory(
            {
              ...item,
              ...(saved || {}),
              id: item.id,
              name: saved?.name || item.name,
              slug: saved?.slug || item.slug,
              type: saved?.type || backendType,
              active: nextActive,
            },
            0,
            backendType
          )
        })
      )

      toast.success(
        `${category.name} is now ${
          nextActive ? 'active' : 'inactive'
        }.`
      )
    } catch (error) {
      await handleApiError(error)
    } finally {
      setSavingCategory(false)
    }
  }

  const hasActiveFilters =
    Boolean(search.trim()) || filter !== 'All'

  const statCards = [
    {
      label: 'Total Categories',
      value: categories.length,
      filterKey: 'All',
      note: 'All Groups',
      icon: Tag,
    },
    {
      label: 'Product Types',
      value: productTypeCount,
      filterKey: 'Product Type',
      note: 'Catalogue',
      icon: Package,
    },
    {
      label: 'Audience Groups',
      value: audienceCount,
      filterKey: 'Audience',
      note: 'Shoppers',
      icon: Users,
    },
    {
      label: 'Fragrance Families',
      value: fragranceCount,
      filterKey: 'Fragrance',
      note: 'Scent Notes',
      icon: Sparkles,
    },
  ]

  const filterTabs = ['All', ...CATEGORY_TYPES]

  // Shared category actions.
  const renderCategoryActions = (category) => (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        disabled={savingCategory}
        onClick={() => openEditModal(category)}
        aria-label={`Edit ${category.name}`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#E2DACB] bg-[#F8F6F1] text-[#5C5347] transition-colors hover:border-[#B18B50] hover:text-[#171512] disabled:opacity-50"
      >
        <Pencil size={14} />
      </button>

      <button
        type="button"
        disabled={savingCategory}
        onClick={() => setDeleteTarget(category)}
        aria-label={`Delete ${category.name}`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#E2DACB] bg-[#F8F6F1] text-[#6E665B] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
      >
        <Trash2 size={14} />
      </button>
    </div>
  )

  // Shared status button.
  const renderStatusButton = (category) => (
    <button
      type="button"
      disabled={savingCategory}
      onClick={() => toggleStatus(category)}
      aria-label={`${
        category.active ? 'Deactivate' : 'Activate'
      } ${category.name}`}
      className={`rounded-full border px-2.5 py-1 text-[10px] font-medium transition-opacity hover:opacity-85 disabled:opacity-50 ${
        category.active
          ? 'border-emerald-200 bg-emerald-50/80 text-emerald-800'
          : 'border-[#E2DACB] bg-[#F8F6F1] text-[#8E8375]'
      }`}
    >
      {category.active ? 'Active' : 'Inactive'}
    </button>
  )

  return (
    <div className="space-y-6 overflow-x-clip bg-[#F8F6F1] p-3.5 pb-14 font-sans text-[#171512] antialiased sm:space-y-7 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFD1] pb-5 sm:flex-row sm:items-end sm:pb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-px w-5 bg-[#B18B50]" />

            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
              Store Management
            </p>
          </div>

          <h2 className="mt-1.5 font-serif text-2xl font-normal tracking-[-0.015em] text-[#171512] sm:text-[32px]">
            Categories<span className="italic text-[#B18B50]">.</span>
          </h2>

          <p className="mt-1.5 text-[12px] text-[#6E665B] sm:text-[12.5px]">
            Organise scents into product types, audience collections, and fragrance families.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          onMouseEnter={() => setIsAddHovered(true)}
          onMouseLeave={() => setIsAddHovered(false)}
          onFocus={() => setIsAddHovered(true)}
          onBlur={() => setIsAddHovered(false)}
          style={{
            backgroundColor: isAddHovered ? '#B18B50' : '#171512',
            color: isAddHovered ? '#171512' : '#E8D5B2',
          }}
          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-sm px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 sm:min-h-[42px] sm:w-auto"
        >
          <Plus size={15} />
          Add Category
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon
          const isSelected = filter === stat.filterKey

          return (
            <motion.button
              key={stat.label}
              type="button"
              onClick={() => setFilter(stat.filterKey)}
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 10 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.3,
                delay: index * 0.05,
              }}
              className={`min-w-0 rounded-sm border p-4 text-left transition-colors sm:p-5 ${
                isSelected
                  ? 'border-[#B18B50] bg-[#FCFBF8] ring-1 ring-[#B18B50]/40'
                  : 'border-[#E6DFD1] bg-[#FCFBF8] hover:border-[#C9B38C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#E6DEC9] bg-[#F4EFE4] text-[#9A7A48]">
                  <Icon size={16} strokeWidth={1.7} />
                </div>

                <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#8E8375]">
                  {stat.note}
                </span>
              </div>

              <p className="mt-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7165]">
                {stat.label}
              </p>

              <p className="mt-1 font-serif text-2xl font-normal tabular-nums text-[#171512]">
                {stat.value}
              </p>
            </motion.button>
          )
        })}
      </div>

      {/* Guidance */}
      <div className="flex items-start gap-3.5 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-4 sm:p-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#E6DEC9] bg-[#F4EFE4] text-[#9A7A48]">
          <Package size={16} strokeWidth={1.75} />
        </div>

        <div className="min-w-0">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#171512]">
            Organising Your Fragrances
          </h3>

          <p className="mt-1 text-[12px] leading-relaxed text-[#6E665B]">
            Product types group bottles by format and shopper segment in your storefront catalogue, while audience and fragrance family filters help narrow collections quickly.
          </p>
        </div>
      </div>

      {/* Categories */}
      <div className="min-w-0 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8]">

        {loadingCategories && (
          <div className="border-b border-[#EAE4DA] px-5 py-4 text-[11px] text-[#8E8375]">
            Loading categories from your store...
          </div>
        )}

        {!loadingCategories && loadingError && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-100 bg-red-50 px-5 py-4 text-[11px] text-red-700">
            <span>{loadingError}</span>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-col gap-3.5 border-b border-[#EAE4DA] p-4 sm:gap-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {filterTabs.map((item) => {
              const active = filter === item

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={`min-h-[34px] rounded-full border px-3.5 py-1 text-[10px] font-medium transition-colors ${
                    active
                      ? 'border-[#171512] bg-[#171512] text-[#E8D5B2]'
                      : 'border-[#E4DDD0] bg-[#F8F6F1] text-[#6E665B] hover:border-[#B18B50] hover:text-[#171512]'
                  }`}
                >
                  {item}
                </button>
              )
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8375]"
              />

              <input
                id="category-search"
                name="categorySearch"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search categories..."
                aria-label="Search categories"
                className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] pl-9 pr-3 text-base text-[#171512] placeholder-[#9C907E] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:h-10 sm:w-60 sm:text-[11.5px]"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setFilter('All')
                }}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E665B] transition-colors hover:border-[#B18B50] hover:text-[#171512] sm:h-10"
              >
                <RotateCcw size={12} />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Mobile Categories */}
        <div className="divide-y divide-[#EAE4DA] md:hidden">
          {filteredCategories.length > 0 ? (
            filteredCategories.map((category) => {
              const count = getProductCount(category)

              return (
                <div
                  key={categoryKey(category)}
                  className="space-y-3 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#E6DEC9] bg-[#F4EFE4] text-[#9A7A48]">
                        {category.type === 'Audience' ? (
                          <Users size={16} />
                        ) : (
                          <Sparkles size={16} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-serif text-[16px] text-[#171512]">
                          {category.name}
                        </p>

                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#6E665B]">
                          {category.description ||
                            `Slug: ${category.slug}`}
                        </p>
                      </div>
                    </div>

                    {renderStatusButton(category)}
                  </div>

                  <div className="flex items-center justify-between border-t border-[#F2EDE4] pt-2.5">
                    <div className="flex items-center gap-2 text-[11px] text-[#5C5347]">
                      <span className="rounded-full bg-[#F5F0E7] px-2.5 py-0.5 text-[9.5px] font-medium text-[#8B6B3B]">
                        {category.type}
                      </span>

                      <span className="tabular-nums">
                        {loadingProducts ? '...' : count}{' '}
                        {count === 1 ? 'scent' : 'scents'}
                      </span>
                    </div>

                    {renderCategoryActions(category)}
                  </div>
                </div>
              )
            })
          ) : (
            <div className="px-4 py-14 text-center">
              <Search
                className="mx-auto text-[#C8B99F]"
                size={24}
              />

              <p className="mt-3 font-serif text-lg text-[#171512]">
                No categories found
              </p>

              <p className="mt-1 text-[11.5px] text-[#6E665B]">
                Try clearing a search filter or create a new category.
              </p>
            </div>
          )}
        </div>

        {/* Desktop Categories */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[700px] text-left">
            <thead>
              <tr className="border-b border-[#EFEAE0] bg-[#F8F6F1] text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#8E8375]">
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Type</th>
                <th className="px-6 py-3.5">Scents</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F2EDE4]">
              {filteredCategories.length > 0 ? (
                filteredCategories.map((category) => (
                  <tr
                    key={categoryKey(category)}
                    className="transition-colors hover:bg-[#FAF8F3]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#E6DEC9] bg-[#F4EFE4] text-[#9A7A48]">
                          {category.type === 'Audience' ? (
                            <Users size={16} />
                          ) : (
                            <Sparkles size={16} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="font-serif text-[15px] text-[#171512]">
                            {category.name}
                          </p>

                          <p className="mt-0.5 text-[11px] text-[#6E665B]">
                            {category.description ||
                              `Slug: ${category.slug}`}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-[#F5F0E7] px-2.5 py-1 text-[10px] font-medium text-[#8B6B3B]">
                        {category.type}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-[12px] font-semibold tabular-nums text-[#171512]">
                      {loadingProducts
                        ? '...'
                        : getProductCount(category)}
                    </td>

                    <td className="px-6 py-4">
                      {renderStatusButton(category)}
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex justify-end">
                        {renderCategoryActions(category)}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="5"
                    className="px-6 py-16 text-center"
                  >
                    <Search
                      className="mx-auto text-[#C8B99F]"
                      size={24}
                    />

                    <p className="mt-3 font-serif text-lg text-[#171512]">
                      No categories found
                    </p>

                    <p className="mt-1 text-[11.5px] text-[#6E665B]">
                      Try clearing a search filter or create a new category.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#EAE4DA] bg-[#FBF9F5] px-4 py-3.5 sm:px-6">
          <p className="text-[10.5px] tabular-nums text-[#8E8375]">
            Showing {filteredCategories.length} of {categories.length} categories
          </p>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeModal()
              }
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="category-modal-title"
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 20 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, y: 16 }
              }
              transition={{ duration: 0.2 }}
              className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-md border border-[#E6DFD1] bg-[#FCFBF8] text-[#171512] shadow-2xl sm:max-h-[90vh] sm:rounded-sm"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EAE4DA] bg-[#FFFEFC] px-4 py-4 sm:px-6">
                <div>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    Taxonomy Editor
                  </p>

                  <h2
                    id="category-modal-title"
                    className="mt-0.5 font-serif text-xl text-[#171512]"
                  >
                    {editingCategory
                      ? 'Edit Category'
                      : 'Create Category'}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={savingCategory}
                  aria-label="Close modal"
                  className="flex h-10 w-10 items-center justify-center rounded-sm text-[#6E665B] transition-colors hover:bg-[#F3EFE6] hover:text-[#171512] disabled:opacity-50 sm:h-9 sm:w-9"
                >
                  <X size={18} />
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="space-y-4 p-4 sm:space-y-5 sm:p-6"
              >
                <div>
                  <label
                    htmlFor="cat-name"
                    className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                  >
                    Category Name
                  </label>

                  <input
                    id="cat-name"
                    name="categoryName"
                    required
                    maxLength={100}
                    value={form.name}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    placeholder="e.g. Woody or VIP Clients"
                    className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cat-type"
                    className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                  >
                    Category Type
                  </label>

                  <select
                    id="cat-type"
                    name="categoryType"
                    value={form.type}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        type: event.target.value,
                      }))
                    }
                    className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                  >
                    {CATEGORY_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="cat-desc"
                    className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                  >
                    Description
                  </label>

                  <textarea
                    id="cat-desc"
                    name="categoryDescription"
                    rows={3}
                    maxLength={500}
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    placeholder="Describe how shoppers use this collection..."
                    className="w-full resize-none rounded-sm border border-[#E2DACB] bg-[#F8F6F1] p-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                  />
                </div>

                <label
                  htmlFor="cat-active"
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] p-4"
                >
                  <div>
                    <p className="text-[12px] font-semibold text-[#171512]">
                      Active category
                    </p>

                    <p className="mt-0.5 text-[11px] text-[#6E665B]">
                      Make this category available across filters and catalogue forms.
                    </p>
                  </div>

                  <input
                    id="cat-active"
                    name="categoryActive"
                    type="checkbox"
                    checked={form.active}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        active: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 shrink-0 accent-[#9A7A48]"
                  />
                </label>

                <div className="flex flex-col-reverse gap-2.5 border-t border-[#EAE4DA] pt-4 sm:flex-row sm:justify-end sm:pt-5">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={savingCategory}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-[#DDD4C6] bg-[#FCFBF8] px-5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#5C5347] transition-colors hover:border-[#B18B50] hover:text-[#171512] disabled:opacity-60 sm:min-h-[40px]"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingCategory}
                    onMouseEnter={() => setIsSaveHovered(true)}
                    onMouseLeave={() => setIsSaveHovered(false)}
                    onFocus={() => setIsSaveHovered(true)}
                    onBlur={() => setIsSaveHovered(false)}
                    style={{
                      backgroundColor: isSaveHovered
                        ? '#B18B50'
                        : '#171512',
                      color: isSaveHovered
                        ? '#171512'
                        : '#E8D5B2',
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-sm px-5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[40px]"
                  >
                    <Check size={15} />

                    {savingCategory
                      ? 'Saving...'
                      : editingCategory
                        ? 'Save Changes'
                        : 'Create Category'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {deleteTarget && (
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]"
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget &&
                !savingCategory
              ) {
                setDeleteTarget(null)
              }
            }}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-category-title"
              aria-describedby="delete-category-description"
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, scale: 0.96 }
              }
              animate={{ opacity: 1, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, scale: 0.96 }
              }
              transition={{ duration: 0.18 }}
              className="w-full max-w-sm rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-5 text-[#171512] shadow-2xl sm:p-6"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-red-200 bg-red-50 text-red-700">
                <Trash2 size={18} />
              </div>

              <h3
                id="delete-category-title"
                className="mt-4 font-serif text-xl"
              >
                Delete category?
              </h3>

              <p
                id="delete-category-description"
                className="mt-2 text-[12px] leading-relaxed text-[#6E665B]"
              >
                Remove{' '}
                <strong className="font-semibold text-[#171512]">
                  {deleteTarget.name}
                </strong>{' '}
                from your admin category list?
              </p>

              <div className="mt-6 flex gap-2.5">
                <button
                  type="button"
                  disabled={savingCategory}
                  onClick={() => setDeleteTarget(null)}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-sm border border-[#DDD4C6] bg-[#F8F6F1] px-4 py-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347] transition-colors hover:border-[#B18B50] disabled:opacity-60"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={savingCategory}
                  onClick={handleDelete}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-sm bg-red-700 px-4 py-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-red-800 disabled:opacity-60"
                >
                  {savingCategory ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default AdminCategories
