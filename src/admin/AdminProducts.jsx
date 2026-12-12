import { useMemo, useState, useEffect, useCallback } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Search,
  Plus,
  Filter,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
  Package,
  AlertTriangle,
  CheckCircle2,
  Layers3,
  ImagePlus,
  ChevronDown,
  Eye,
  RotateCcw,
  Sparkles,
  Tag,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'

import { useAdminAuth } from '../context/AdminAuthContext'

const API_URL = 'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=85'

const BASE_SCENT_FAMILIES = [
  'Oud & Oriental',
  'Woody',
  'Floral',
  'Fresh Aquatic',
  'Citrus',
  'Amber & Spicy',
  'Gourmand',
  'Fruity',
  'Aromatic',
  'Musk & Powdery',
]

const DEFAULT_PRODUCT_TYPES = [
  'Perfume',
  'Body Mist',
  'Mini Perfumes',
  'Sweet Combos',
  'Body Sprays',
  'Deodorants',
]

const CONCENTRATION_OPTIONS = [
  'Eau de Parfum',
  'Eau de Toilette',
  'Extrait de Parfum',
  'Eau de Cologne',
  'Parfum',
  'Body Mist',
  'Perfume Oil',
  'Not Applicable',
]

const formatPrice = (amount) => {
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return '₦0'
  return `₦${numeric.toLocaleString('en-NG', {
    maximumFractionDigits: 0,
  })}`
}

const emptyProduct = {
  name: '',
  brand: '',
  categories: [],
  scentFamily: '',
  size: '100ml',
  concentration: 'Eau de Parfum',
  price: '',
  oldPrice: '',
  image: '',
  imageId: null,
  inStock: true,
  description: '',
  notesText: '',
  bestseller: false,
  rating: 4.8,
  isNew: true,
  featured: false,
  reviewCount: 0,
  status: 'publish',
}

const STATUS_STYLES = {
  Available: 'border-emerald-200 bg-emerald-50/80 text-emerald-800',
  'Out of stock': 'border-red-200 bg-red-50/80 text-red-700',
}

const STATUS_LABELS = {
  publish: 'Published',
  draft: 'Draft',
  pending: 'Pending',
  private: 'Private',
}

async function productApiRequest(endpoint, token, options = {}) {
  const isFormData = options.body instanceof FormData

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  })

  const result = await response.json().catch(() => ({}))

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message ||
        result?.data?.message ||
        result?.code ||
        'The request failed. Please try again.'
    )
  }

  return result
}

function extractProducts(result) {
  const data = result?.data ?? result

  if (Array.isArray(data)) return data
  if (Array.isArray(data?.products)) return data.products
  if (Array.isArray(data?.data)) return data.data

  return []
}

function extractProduct(result) {
  const data = result?.data ?? result
  return data?.product ?? data
}

function extractCategories(result) {
  const data = result?.data ?? result

  if (Array.isArray(data)) return data
  if (Array.isArray(data?.categories)) return data.categories

  return []
}

function normalizeCategory(category) {
  if (typeof category === 'string') {
    return {
      id: null,
      name: category,
      slug: category,
      type: 'Audience',
      active: true,
    }
  }

  return {
    id: category.id ?? null,
    name: String(category.name || category.slug || '').trim(),
    slug: String(category.slug || '').trim(),
    type: category.type || 'Audience',
    active: category.active !== false,
    count: Number(category.count || 0),
    description: category.description || '',
  }
}

function normalizeProduct(product) {
  const categories = Array.isArray(product.categories)
    ? product.categories
    : product.category
      ? [product.category]
      : []

  return {
    ...product,
    id: Number(product.id),
    name: product.name || '',
    brand: product.brand || '',
    categories,
    categoryNames: Array.isArray(product.categoryNames)
      ? product.categoryNames
      : [],
    scentFamily: product.scentFamily || '',
    price: Number(product.price || 0),
    oldPrice:
      product.oldPrice !== null &&
      product.oldPrice !== undefined &&
      product.oldPrice !== ''
        ? Number(product.oldPrice)
        : null,
    size: product.size || '100ml',
    concentration: product.concentration || '',
    description: product.description || '',
    notes: Array.isArray(product.notes) ? product.notes : [],
    image: product.image || '',
    inStock: product.inStock !== false,
    featured: Boolean(product.featured),
    bestseller: Boolean(product.bestseller),
    isNew: Boolean(product.isNew),
    rating: Number(product.rating || 0),
    reviewCount: Number(product.reviewCount || 0),
    status: product.status || 'publish',
  }
}

function StatCard({ icon: Icon, label, value, note, onClick, active }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-w-0 rounded-sm border p-3.5 text-left transition-colors sm:p-5 ${
        active
          ? 'border-[#B18B50] bg-[#FCFBF8] ring-1 ring-[#B18B50]/40'
          : 'border-[#E6DFD1] bg-[#FCFBF8] hover:border-[#C9B38C]'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-[#E6DEC9] bg-[#F4EFE4] text-[#9A7A48] sm:h-10 sm:w-10">
          <Icon size={16} strokeWidth={1.7} />
        </div>
        <span className="truncate text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8E8375] sm:text-[10px]">
          {note}
        </span>
      </div>
      <p className="mt-3 truncate text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#7A7165] sm:mt-4 sm:text-[10.5px]">
        {label}
      </p>
      <h3 className="mt-1 font-serif text-xl font-normal tabular-nums text-[#171512] sm:mt-1.5 sm:text-2xl">
        {value}
      </h3>
    </button>
  )
}

function FieldLabel({ htmlFor, children }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
    >
      {children}
    </label>
  )
}

function inputClass(extra = '') {
  return `h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px] ${extra}`
}

export default function AdminProducts() {
  const prefersReducedMotion = useReducedMotion()
  const { admin } = useAdminAuth()

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [savingProduct, setSavingProduct] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [productsError, setProductsError] = useState('')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [familyFilter, setFamilyFilter] = useState('All')
  const [stockFilter, setStockFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [previewProduct, setPreviewProduct] = useState(null)
  const [form, setForm] = useState(emptyProduct)
  const [menuId, setMenuId] = useState(null)

  const [newCategoryName, setNewCategoryName] = useState('')
  const [creatingCategory, setCreatingCategory] = useState(false)

  const [isAddBtnHovered, setIsAddBtnHovered] = useState(false)
  const [isSubmitBtnHovered, setIsSubmitBtnHovered] = useState(false)

  // Audience / Product Type categories (excludes Fragrance family records)
  const productTypeCategories = useMemo(
    () => categories.filter((category) => category.type !== 'Fragrance'),
    [categories]
  )

  const activeCategories = useMemo(
    () => productTypeCategories.filter((category) => category.active),
    [productTypeCategories]
  )

  // Complete merged Scent Families list from API + existing products + standard perfumery families
  const scentFamilyOptions = useMemo(() => {
    const seen = new Map()

    const addFamily = (rawName) => {
      const name = String(rawName || '').trim()
      if (!name || name.toLowerCase() === 'all') return
      const key = name.toLowerCase()
      if (!seen.has(key)) {
        seen.set(key, name)
      }
    }

    // 1. Live Fragrance Families from /categories API
    categories
      .filter((cat) => cat.type === 'Fragrance' && cat.active !== false)
      .forEach((cat) => addFamily(cat.name))

    // 2. Any Scent Families already assigned on existing products
    products.forEach((product) => addFamily(product.scentFamily))

    // 3. Standard perfumery families so the dropdown always has complete choices
    BASE_SCENT_FAMILIES.forEach((family) => addFamily(family))

    return Array.from(seen.values())
  }, [categories, products])

  const loadProducts = useCallback(async () => {
    if (!admin?.token) {
      setLoadingProducts(false)
      return
    }

    setLoadingProducts(true)
    setProductsError('')

    try {
      const collected = []
      const seenIds = new Set()
      let page = 1
      const maxPages = 10

      while (page <= maxPages) {
        const result = await productApiRequest(
          `/products?include_drafts=1&page=${page}`,
          admin.token
        )

        const batch = extractProducts(result).map(normalizeProduct)
        if (batch.length === 0) break

        let addedInBatch = 0
        for (const item of batch) {
          if (!seenIds.has(item.id)) {
            seenIds.add(item.id)
            collected.push(item)
            addedInBatch++
          }
        }

        if (batch.length < 100 || addedInBatch === 0) break
        page++
      }

      setProducts(collected)
    } catch (error) {
      setProductsError(error.message)
      toast.error(error.message)
    } finally {
      setLoadingProducts(false)
    }
  }, [admin?.token])

  const loadCategories = useCallback(async () => {
    if (!admin?.token) {
      setLoadingCategories(false)
      return
    }

    setLoadingCategories(true)

    try {
      const result = await productApiRequest('/categories', admin.token)

      const loaded = extractCategories(result)
        .map(normalizeCategory)
        .filter((category) => category.name)

      setCategories(loaded)
    } catch (error) {
      toast.error(`Could not load product categories: ${error.message}`)
    } finally {
      setLoadingCategories(false)
    }
  }, [admin?.token])

  const refreshCatalogue = useCallback(async () => {
    await Promise.all([loadProducts(), loadCategories()])
  }, [loadProducts, loadCategories])

  useEffect(() => {
    if (admin?.token) {
      refreshCatalogue()
    } else {
      setLoadingProducts(false)
      setLoadingCategories(false)
    }
  }, [admin?.token, refreshCatalogue])

  useEffect(() => {
    setCurrentPage(1)
  }, [search, categoryFilter, familyFilter, stockFilter, statusFilter, pageSize])

  useEffect(() => {
    if (!modalOpen && !previewProduct && !menuId) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (modalOpen) closeModal()
        setPreviewProduct(null)
        setMenuId(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [modalOpen, previewProduct, menuId])

  const activeCount = useMemo(
    () => products.filter((product) => product.inStock).length,
    [products]
  )

  const outOfStockCount = useMemo(
    () => products.filter((product) => !product.inStock).length,
    [products]
  )

  const featuredCount = useMemo(
    () => products.filter((product) => product.featured).length,
    [products]
  )

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()

    return products.filter((product) => {
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.scentFamily.toLowerCase().includes(q) ||
        product.notes.some((note) => String(note).toLowerCase().includes(q)) ||
        product.categories.some((category) =>
          String(category).toLowerCase().includes(q)
        )

      const matchesCategory =
        categoryFilter === 'All' || product.categories.includes(categoryFilter)

      const matchesFamily =
        familyFilter === 'All' || product.scentFamily === familyFilter

      const matchesStock =
        stockFilter === 'All' ||
        (stockFilter === 'Available' && product.inStock) ||
        (stockFilter === 'Out of stock' && !product.inStock) ||
        (stockFilter === 'Featured' && product.featured)

      const matchesStatus =
        statusFilter === 'All' || product.status === statusFilter

      return (
        matchesSearch &&
        matchesCategory &&
        matchesFamily &&
        matchesStock &&
        matchesStatus
      )
    })
  }, [
    products,
    search,
    categoryFilter,
    familyFilter,
    stockFilter,
    statusFilter,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const startIndex = (safePage - 1) * pageSize

  const paginatedProducts = useMemo(
    () => filteredProducts.slice(startIndex, startIndex + pageSize),
    [filteredProducts, startIndex, pageSize]
  )

  const getCategoryNames = (product) => {
    if (product.categoryNames?.length) return product.categoryNames

    return product.categories.map((slug) => {
      const category = productTypeCategories.find((item) => item.slug === slug)
      return category?.name || slug
    })
  }

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const toggleCategory = (slug) => {
    setForm((current) => {
      const selected = current.categories || []
      const exists = selected.includes(slug)

      return {
        ...current,
        categories: exists
          ? selected.filter((item) => item !== slug)
          : [...selected, slug],
      }
    })
  }

  const openAddModal = () => {
    setMenuId(null)
    setEditingProduct(null)
    setForm({
      ...emptyProduct,
      scentFamily: scentFamilyOptions[0] || '',
      categories: [],
    })
    setModalOpen(true)
  }

  const openEditModal = (product) => {
    setMenuId(null)
    setEditingProduct(product)

    setForm({
      ...emptyProduct,
      ...product,
      categories: [...(product.categories || [])],
      price: product.price ?? '',
      oldPrice: product.oldPrice ?? '',
      notesText: (product.notes || []).join(', '),
      status: product.status || 'publish',
    })

    setModalOpen(true)
  }

  const closeModal = () => {
    if (savingProduct || uploadingImage) return

    setModalOpen(false)
    setEditingProduct(null)
    setForm({ ...emptyProduct })
  }

  const handleImageUpload = async (event) => {
    const input = event.target
    const file = input.files?.[0]

    if (!file) return

    if (!admin?.token) {
      toast.error('Your admin session is unavailable. Please log in again.')
      input.value = ''
      return
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Only JPG, PNG and WebP images are allowed.')
      input.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size cannot exceed 5MB.')
      input.value = ''
      return
    }

    const formData = new FormData()
    formData.append('file', file)

    setUploadingImage(true)

    try {
      const result = await productApiRequest('/media', admin.token, {
        method: 'POST',
        body: formData,
      })

      const uploadedImage = result?.data

      if (!uploadedImage?.id || !uploadedImage?.url) {
        throw new Error('The server did not return a valid image.')
      }

      setForm((current) => ({
        ...current,
        imageId: Number(uploadedImage.id),
        image: uploadedImage.url,
      }))

      toast.success('Product image uploaded successfully.')
    } catch (error) {
      toast.error(error.message || 'Image upload failed.')
    } finally {
      setUploadingImage(false)
      input.value = ''
    }
  }

  const handleCreateCategory = async () => {
    const name = newCategoryName.trim()

    if (!name) {
      toast.error('Enter a category name.')
      return
    }

    if (!admin?.token) {
      toast.error('Please log in again.')
      return
    }

    setCreatingCategory(true)

    try {
      const result = await productApiRequest('/categories', admin.token, {
        method: 'POST',
        body: JSON.stringify({
          name,
          type: 'Audience',
          description: '',
          active: true,
        }),
      })

      const created = normalizeCategory(result?.data?.category)

      if (!created.slug) {
        await loadCategories()
      } else {
        setCategories((current) => [...current, created])
      }

      setNewCategoryName('')
      toast.success('Product category created.')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setCreatingCategory(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!admin?.token) {
      toast.error('Your admin session is unavailable. Please log in again.')
      return
    }

    if (!form.name.trim()) {
      toast.error('Please enter the product name.')
      return
    }

    if (
      form.price === '' ||
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) < 0
    ) {
      toast.error('Enter a valid product price.')
      return
    }

    if (!form.categories?.length) {
      toast.error('Select at least one product category.')
      return
    }

    const parsedNotes = (form.notesText || '')
      .split(',')
      .map((note) => note.trim())
      .filter(Boolean)

    const numericPrice = Number(form.price)
    const numericOldPrice =
      form.oldPrice !== '' && form.oldPrice !== null
        ? Number(form.oldPrice)
        : null

    if (
      numericOldPrice !== null &&
      (!Number.isFinite(numericOldPrice) || numericOldPrice < 0)
    ) {
      toast.error('Enter a valid previous price.')
      return
    }

    const productData = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.categories[0],
      categories: form.categories,
      scentFamily: form.scentFamily,
      price: numericPrice,
      oldPrice:
        numericOldPrice !== null && numericOldPrice > numericPrice
          ? numericOldPrice
          : null,
      size: form.size || '100ml',
      concentration: form.concentration,
      description: form.description,
      notes: parsedNotes,
      inStock: Boolean(form.inStock),
      featured: Boolean(form.featured),
      bestseller: Boolean(form.bestseller),
      isNew: Boolean(form.isNew),
      rating: Number(form.rating || 0),
      reviewCount: Number(form.reviewCount || 0),
      status: form.status,
      ...(form.imageId ? { imageId: Number(form.imageId) } : {}),
    }

    setSavingProduct(true)

    try {
      if (editingProduct) {
        const result = await productApiRequest(
          `/products/${editingProduct.id}`,
          admin.token,
          {
            method: 'PUT',
            body: JSON.stringify(productData),
          }
        )

        const returnedProduct = extractProduct(result)

        const savedProduct = normalizeProduct({
          ...editingProduct,
          ...productData,
          ...returnedProduct,
          id: editingProduct.id,
        })

        setProducts((current) =>
          current.map((product) =>
            product.id === editingProduct.id ? savedProduct : product
          )
        )

        setPreviewProduct((current) =>
          current?.id === editingProduct.id ? savedProduct : current
        )

        toast.success('Product updated successfully.')
      } else {
        const result = await productApiRequest('/products', admin.token, {
          method: 'POST',
          body: JSON.stringify(productData),
        })

        const returnedProduct = extractProduct(result)

        if (!returnedProduct?.id) {
          throw new Error(
            'The product request completed, but the API did not return a product ID. Refresh the catalogue.'
          )
        }

        const savedProduct = normalizeProduct(returnedProduct)

        setProducts((current) => [savedProduct, ...current])
        toast.success('New product added successfully.')
      }

      setModalOpen(false)
      setEditingProduct(null)
      setForm({ ...emptyProduct })
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSavingProduct(false)
    }
  }

  const toggleStockStatus = async (id) => {
    if (!admin?.token) {
      toast.error('Please log in again.')
      return
    }

    const product = products.find((item) => item.id === id)
    if (!product) return

    setMenuId(null)

    const newStockStatus = !product.inStock

    try {
      const result = await productApiRequest(`/products/${id}`, admin.token, {
        method: 'PUT',
        body: JSON.stringify({ inStock: newStockStatus }),
      })

      const updatedProduct = normalizeProduct({
        ...product,
        ...extractProduct(result),
        inStock: newStockStatus,
      })

      setProducts((current) =>
        current.map((item) => (item.id === id ? updatedProduct : item))
      )

      setPreviewProduct((current) =>
        current?.id === id ? updatedProduct : current
      )

      toast.success(
        newStockStatus
          ? 'Product marked as available.'
          : 'Product marked out of stock.'
      )
    } catch (error) {
      toast.error(error.message)
    }
  }

  const deleteProduct = async (id) => {
    if (!admin?.token) {
      toast.error('Please log in again.')
      return
    }

    setMenuId(null)

    const confirmed = window.confirm(
      'Are you sure you want to permanently delete this product?'
    )

    if (!confirmed) return

    try {
      await productApiRequest(`/products/${id}`, admin.token, {
        method: 'DELETE',
      })

      setProducts((current) => current.filter((product) => product.id !== id))
      setPreviewProduct((current) => (current?.id === id ? null : current))

      toast.success('Product deleted successfully.')
    } catch (error) {
      toast.error(error.message)
    }
  }

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categoryFilter !== 'All' ||
    familyFilter !== 'All' ||
    stockFilter !== 'All' ||
    statusFilter !== 'All'

  const resetFilters = () => {
    setSearch('')
    setCategoryFilter('All')
    setFamilyFilter('All')
    setStockFilter('All')
    setStatusFilter('All')
  }

  const productMenu = (product) => (
    <div className="absolute right-0 top-10 z-30 w-44 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-1 text-left shadow-xl">
      <button
        type="button"
        onClick={() => openEditModal(product)}
        className="flex w-full items-center gap-2 rounded-sm px-3 py-2.5 text-[12px] text-[#4B4339] hover:bg-[#F3EFE6]"
      >
        <Pencil size={14} className="text-[#9A7A48]" />
        Edit product
      </button>

      <button
        type="button"
        onClick={() => toggleStockStatus(product.id)}
        className="flex w-full items-center gap-2 rounded-sm px-3 py-2.5 text-[12px] text-[#4B4339] hover:bg-[#F3EFE6]"
      >
        <CheckCircle2 size={14} className="text-[#9A7A48]" />
        {product.inStock ? 'Mark out of stock' : 'Mark available'}
      </button>

      <button
        type="button"
        onClick={() => deleteProduct(product.id)}
        className="flex w-full items-center gap-2 rounded-sm px-3 py-2.5 text-[12px] text-red-700 hover:bg-red-50"
      >
        <Trash2 size={14} />
        Delete product
      </button>
    </div>
  )

  return (
    <div className="space-y-6 overflow-x-clip bg-[#F8F6F1] p-3.5 pb-14 font-sans text-[#171512] antialiased sm:space-y-7 sm:p-6 lg:p-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFD1] pb-5 sm:flex-row sm:items-end sm:pb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-px w-5 bg-[#B18B50]" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
              Inventory Management
            </p>
          </div>

          <h2 className="mt-1.5 font-serif text-2xl font-normal tracking-[-0.015em] text-[#171512] sm:text-[32px]">
            Products<span className="italic text-[#B18B50]">.</span>
          </h2>

          <p className="mt-1.5 text-[12px] text-[#6E665B] sm:text-[12.5px]">
            Manage products, product types, fragrance details and availability.
          </p>
        </div>

        <div className="flex w-full gap-2 sm:w-auto">
          <button
            type="button"
            onClick={refreshCatalogue}
            disabled={loadingProducts || loadingCategories}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-sm border border-[#E2DACB] bg-[#FCFBF8] px-4 text-[10px] font-semibold uppercase tracking-[0.13em] text-[#5C5347] hover:border-[#B18B50] disabled:opacity-50 sm:min-h-[42px]"
            title="Refresh catalogue"
          >
            <RefreshCw
              size={14}
              className={
                loadingProducts || loadingCategories ? 'animate-spin' : ''
              }
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={openAddModal}
            onMouseEnter={() => setIsAddBtnHovered(true)}
            onMouseLeave={() => setIsAddBtnHovered(false)}
            onFocus={() => setIsAddBtnHovered(true)}
            onBlur={() => setIsAddBtnHovered(false)}
            style={{
              backgroundColor: isAddBtnHovered ? '#B18B50' : '#171512',
              color: isAddBtnHovered ? '#171512' : '#E8D5B2',
            }}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-sm px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 sm:min-h-[42px] sm:flex-initial"
          >
            <Plus
              size={15}
              style={{ color: isAddBtnHovered ? '#171512' : '#E8D5B2' }}
            />
            <span style={{ color: isAddBtnHovered ? '#171512' : '#E8D5B2' }}>
              Add Product
            </span>
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4">
        <StatCard
          icon={Package}
          label="Total Products"
          value={products.length}
          note="All Products"
          active={stockFilter === 'All'}
          onClick={() => setStockFilter('All')}
        />
        <StatCard
          icon={CheckCircle2}
          label="Available"
          value={activeCount}
          note="In Stock"
          active={stockFilter === 'Available'}
          onClick={() =>
            setStockFilter((prev) =>
              prev === 'Available' ? 'All' : 'Available'
            )
          }
        />
        <StatCard
          icon={AlertTriangle}
          label="Out of Stock"
          value={outOfStockCount}
          note="Restock"
          active={stockFilter === 'Out of stock'}
          onClick={() =>
            setStockFilter((prev) =>
              prev === 'Out of stock' ? 'All' : 'Out of stock'
            )
          }
        />
        <StatCard
          icon={Layers3}
          label="Featured Products"
          value={featuredCount}
          note="Spotlight"
          active={stockFilter === 'Featured'}
          onClick={() =>
            setStockFilter((prev) => (prev === 'Featured' ? 'All' : 'Featured'))
          }
        />
      </div>

      {/* Catalogue */}
      <div className="rounded-sm border border-[#E6DFD1] bg-[#FCFBF8]">
        {/* Toolbar */}
        <div className="flex flex-col gap-3.5 border-b border-[#EAE4DA] p-4 sm:p-5">
          <div>
            <h3 className="font-serif text-lg font-normal text-[#171512] sm:text-xl">
              Product Catalogue
            </h3>
            <p className="mt-0.5 text-[11px] tabular-nums text-[#6E665B]">
              {filteredProducts.length} product(s) matched
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8375]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="h-10 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] pl-9 pr-3 text-base outline-none focus:border-[#B18B50] sm:text-[11.5px]"
              />
            </div>

            <div className="relative">
              <Tag
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9A7A48]"
              />
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                aria-label="Filter by product type"
                className="h-10 w-full appearance-none rounded-sm border border-[#E2DACB] bg-[#F8F6F1] pl-8 pr-8 text-[11.5px] text-[#4B4339] outline-none focus:border-[#B18B50]"
              >
                <option value="All">All product types</option>
                {productTypeCategories.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8375]"
              />
            </div>

            <div className="relative">
              <Filter
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9A7A48]"
              />
              <select
                value={familyFilter}
                onChange={(event) => setFamilyFilter(event.target.value)}
                aria-label="Filter by fragrance family"
                className="h-10 w-full appearance-none rounded-sm border border-[#E2DACB] bg-[#F8F6F1] pl-8 pr-8 text-[11.5px] text-[#4B4339] outline-none focus:border-[#B18B50]"
              >
                <option value="All">All scent families</option>
                {scentFamilyOptions.map((family) => (
                  <option key={family} value={family}>
                    {family}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8375]"
              />
            </div>

            <select
              value={stockFilter}
              onChange={(event) => setStockFilter(event.target.value)}
              aria-label="Filter by stock"
              className="h-10 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3 text-[11.5px] text-[#4B4339] outline-none focus:border-[#B18B50]"
            >
              <option value="All">All availability</option>
              <option value="Available">Available</option>
              <option value="Out of stock">Out of stock</option>
              <option value="Featured">Featured</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by publication status"
              className="h-10 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3 text-[11.5px] text-[#4B4339] outline-none focus:border-[#B18B50]"
            >
              <option value="All">All statuses</option>
              <option value="publish">Published</option>
              <option value="draft">Drafts</option>
            </select>
          </div>

          {hasActiveFilters && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8E8375] hover:text-[#171512]"
              >
                <RotateCcw size={12} />
                Reset filters
              </button>
            </div>
          )}
        </div>

        {/* Loading */}
        {loadingProducts && (
          <div className="flex flex-col items-center justify-center gap-3 px-4 py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E6DFD1] border-t-[#B18B50]" />
            <p className="text-[11px] text-[#8E8375]">
              Loading your WooCommerce catalogue...
            </p>
          </div>
        )}

        {/* Error */}
        {!loadingProducts && productsError && (
          <div className="px-4 py-12 text-center">
            <AlertTriangle className="mx-auto text-red-500" size={26} />
            <p className="mt-3 font-serif text-lg text-[#171512]">
              Could not load products
            </p>
            <p className="mt-1 text-[11.5px] text-[#6E665B]">
              {productsError}
            </p>
            <button
              type="button"
              onClick={loadProducts}
              style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
              className="mt-4 rounded-sm px-5 py-2.5 text-[10px] font-semibold uppercase tracking-wider"
            >
              Try again
            </button>
          </div>
        )}

        {/* Mobile Cards */}
        {!loadingProducts && !productsError && (
          <div className="divide-y divide-[#EAE4DA] md:hidden">
            {paginatedProducts.map((product) => {
              const isMenuOpen = menuId === product.id
              const productCategories = getCategoryNames(product)

              return (
                <div key={product.id} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <img
                      src={product.image || DEFAULT_IMAGE}
                      alt={product.name}
                      loading="lazy"
                      className="h-16 w-14 shrink-0 rounded-sm border border-[#E8E1D5] bg-[#F4EFE4] object-cover"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-serif text-[16px] text-[#171512]">
                            {product.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-[#6E665B]">
                            {product.brand || 'No brand'}
                            {product.size ? ` · ${product.size}` : ''}
                          </p>
                        </div>

                        <div className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setMenuId(isMenuOpen ? null : product.id)
                            }
                            aria-label={`More actions for ${product.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] text-[#5C5347]"
                          >
                            <MoreHorizontal size={16} />
                          </button>
                          {isMenuOpen && productMenu(product)}
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span className="text-[12.5px] font-semibold tabular-nums text-[#171512]">
                          {formatPrice(product.price)}
                        </span>

                        <button
                          type="button"
                          onClick={() => toggleStockStatus(product.id)}
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-medium ${
                            product.inStock
                              ? STATUS_STYLES.Available
                              : STATUS_STYLES['Out of stock']
                          }`}
                        >
                          {product.inStock ? 'Available' : 'Out of stock'}
                        </button>

                        {product.status === 'draft' && (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[9.5px] text-amber-800">
                            Draft
                          </span>
                        )}

                        {product.featured && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#9A7A48]">
                            <Sparkles size={10} />
                            Featured
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-3 border-t border-[#F2EDE4] pt-2.5 text-[11px] text-[#6E665B]">
                    <div className="min-w-0">
                      <p className="truncate">
                        {productCategories.join(', ') || 'Uncategorised'}
                      </p>
                      <p className="mt-1 truncate">
                        {product.scentFamily || 'No scent family'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewProduct(product)}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#171512]"
                    >
                      <Eye size={13} className="text-[#9A7A48]" />
                      Inspect
                    </button>
                  </div>
                </div>
              )
            })}

            {paginatedProducts.length === 0 && (
              <div className="px-4 py-14 text-center">
                <Package className="mx-auto text-[#C8B99F]" size={28} />
                <p className="mt-3 font-serif text-lg text-[#171512]">
                  No products found
                </p>
                <p className="mt-1 text-[11.5px] text-[#6E665B]">
                  Try clearing a filter or add a new product.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Desktop Table */}
        {!loadingProducts && !productsError && (
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1050px] text-left">
              <thead>
                <tr className="border-b border-[#EFEAE0] bg-[#F8F6F1] text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#8E8375]">
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Product Type</th>
                  <th className="px-5 py-3.5">Scent Family</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Availability</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Featured</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F2EDE4]">
                {paginatedProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="transition-colors hover:bg-[#FAF8F3]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={product.image || DEFAULT_IMAGE}
                          alt={product.name}
                          loading="lazy"
                          className="h-12 w-12 shrink-0 rounded-sm border border-[#E8E1D5] bg-[#F4EFE4] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-serif text-[15px] text-[#171512]">
                            {product.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-[#6E665B]">
                            {product.brand || 'No brand'}
                            {product.size ? ` · ${product.size}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="max-w-[190px] px-5 py-3.5 text-[11.5px] text-[#5C5347]">
                      <span className="line-clamp-2">
                        {getCategoryNames(product).join(', ') || '—'}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-[12px] text-[#5C5347]">
                      {product.scentFamily || '—'}
                    </td>

                    <td className="px-5 py-3.5">
                      <p className="text-[12px] font-semibold tabular-nums text-[#171512]">
                        {formatPrice(product.price)}
                      </p>
                      {product.oldPrice && product.oldPrice > product.price && (
                        <p className="text-[10.5px] tabular-nums text-[#9C907E] line-through">
                          {formatPrice(product.oldPrice)}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleStockStatus(product.id)}
                        title="Click to toggle stock status"
                        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-medium transition-opacity hover:opacity-85 ${
                          product.inStock
                            ? STATUS_STYLES.Available
                            : STATUS_STYLES['Out of stock']
                        }`}
                      >
                        {product.inStock ? 'Available' : 'Out of stock'}
                      </button>
                    </td>

                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] ${
                          product.status === 'publish'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {STATUS_LABELS[product.status] || product.status}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      {product.featured ? (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#9A7A48]">
                          <Sparkles size={11} /> Yes
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#9C907E]">No</span>
                      )}
                    </td>

                    <td className="relative px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewProduct(product)}
                          aria-label={`Quick view ${product.name}`}
                          className="rounded-sm p-2 text-[#6E665B] hover:bg-[#EFEAE0] hover:text-[#171512]"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMenuId(menuId === product.id ? null : product.id)
                          }
                          aria-label={`More actions for ${product.name}`}
                          className="rounded-sm p-2 text-[#6E665B] hover:bg-[#EFEAE0] hover:text-[#171512]"
                        >
                          <MoreHorizontal size={17} />
                        </button>
                      </div>
                      {menuId === product.id && productMenu(product)}
                    </td>
                  </tr>
                ))}

                {paginatedProducts.length === 0 && (
                  <tr>
                    <td colSpan="8" className="px-5 py-16 text-center">
                      <Package className="mx-auto text-[#C8B99F]" size={28} />
                      <p className="mt-3 font-serif text-lg text-[#171512]">
                        No products found
                      </p>
                      <p className="mt-1 text-[11.5px] text-[#6E665B]">
                        Try clearing a filter or add a new product.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="flex flex-col gap-3 border-t border-[#EAE4DA] bg-[#FBF9F5] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap items-center gap-3 text-[10.5px] tabular-nums text-[#8E8375]">
            <span>
              Showing{' '}
              {filteredProducts.length === 0
                ? 0
                : `${startIndex + 1}–${Math.min(startIndex + pageSize, filteredProducts.length)}`}{' '}
              of {filteredProducts.length} filtered ({products.length} loaded)
            </span>

            <label className="inline-flex items-center gap-1.5">
              <span>Per page:</span>
              <select
                value={pageSize}
                onChange={(event) => setPageSize(Number(event.target.value))}
                aria-label="Items per page"
                className="h-8 rounded-sm border border-[#E2DACB] bg-[#FCFBF8] px-2 text-[11px] text-[#4B4339] outline-none focus:border-[#B18B50]"
              >
                <option value={10}>10</option>
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </label>
          </div>

          {filteredProducts.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={safePage <= 1}
                className="h-8 rounded-sm border border-[#E2DACB] bg-[#FCFBF8] px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4B4339] hover:border-[#B18B50] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Prev
              </button>

              <span className="px-2.5 text-[11px] font-medium tabular-nums text-[#171512]">
                Page {safePage} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={safePage >= totalPages}
                className="h-8 rounded-sm border border-[#E2DACB] bg-[#FCFBF8] px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4B4339] hover:border-[#B18B50] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick View Drawer */}
      <AnimatePresence>
        {previewProduct && (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={
                prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }
              }
              onClick={() => setPreviewProduct(null)}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
              aria-label="Close product preview"
            />

            <motion.aside
              initial={prefersReducedMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '100%' }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', damping: 30, stiffness: 260 }
              }
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col border-l border-[#E6DFD1] bg-[#FCFBF8] text-[#171512] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#EAE4DA] bg-[#FFFEFC] px-5 py-4 sm:px-6 sm:py-5">
                <div className="min-w-0">
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    Product Details
                  </p>
                  <h3 className="mt-1 truncate font-serif text-xl text-[#171512]">
                    {previewProduct.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewProduct(null)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#E6DFD1] text-[#6E665B] hover:border-[#B18B50] hover:text-[#171512]"
                  aria-label="Close preview"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-sm border border-[#E6DFD1] bg-[#F4EFE4]">
                  <img
                    src={previewProduct.image || DEFAULT_IMAGE}
                    alt={previewProduct.name}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9A7A48]">
                      {previewProduct.brand || 'No brand'}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#6E665B]">
                      {previewProduct.concentration || '—'} ·{' '}
                      {previewProduct.size || '100ml'}
                    </p>
                  </div>
                  <p className="shrink-0 font-serif text-2xl tabular-nums text-[#171512]">
                    {formatPrice(previewProduct.price)}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                    Product Categories
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {getCategoryNames(previewProduct).map((name) => (
                      <span
                        key={name}
                        className="rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-2.5 py-1 text-[11px] text-[#4B4339]"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] p-3">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8E8375]">
                      Scent Family
                    </p>
                    <p className="mt-1 text-[12px] text-[#171512]">
                      {previewProduct.scentFamily || '—'}
                    </p>
                  </div>
                  <div className="rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] p-3">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8E8375]">
                      Publication
                    </p>
                    <p className="mt-1 text-[12px] text-[#171512]">
                      {STATUS_LABELS[previewProduct.status] ||
                        previewProduct.status}
                    </p>
                  </div>
                </div>

                <p className="text-[12.5px] leading-relaxed text-[#5C5347]">
                  {previewProduct.description ||
                    'No product description has been added.'}
                </p>

                {previewProduct.notes?.length > 0 && (
                  <div>
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9A7A48]">
                      Key Scent Notes
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {previewProduct.notes.map((note) => (
                        <span
                          key={note}
                          className="rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-2.5 py-1 text-[11px] text-[#4B4339]"
                        >
                          {note}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {previewProduct.featured && (
                    <span className="rounded-full bg-[#F4EFE4] px-3 py-1 text-[10px] text-[#9A7A48]">
                      Featured
                    </span>
                  )}
                  {previewProduct.bestseller && (
                    <span className="rounded-full bg-[#F4EFE4] px-3 py-1 text-[10px] text-[#9A7A48]">
                      Bestseller
                    </span>
                  )}
                  {previewProduct.isNew && (
                    <span className="rounded-full bg-[#F4EFE4] px-3 py-1 text-[10px] text-[#9A7A48]">
                      New Arrival
                    </span>
                  )}
                  <span
                    className={`rounded-full px-3 py-1 text-[10px] ${
                      previewProduct.inStock
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {previewProduct.inStock ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>
              </div>

              <div className="flex gap-3 border-t border-[#EAE4DA] bg-[#FFFEFC] p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => {
                    const target = previewProduct
                    setPreviewProduct(null)
                    openEditModal(target)
                  }}
                  style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-sm text-[10.5px] font-semibold uppercase tracking-[0.16em] hover:opacity-90"
                >
                  <Pencil size={13} style={{ color: '#E8D5B2' }} />
                  <span style={{ color: '#E8D5B2' }}>Edit Product</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Add / Edit Product Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 16 }}
              transition={{ duration: 0.2 }}
              className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-md border border-[#E6DFD1] bg-[#FCFBF8] text-[#171512] shadow-2xl sm:max-h-[90vh] sm:rounded-sm"
            >
              {/* Modal Header */}
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EAE4DA] bg-[#FFFEFC] px-4 py-4 sm:px-6">
                <div>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    Catalogue Editor
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl text-[#171512]">
                    {editingProduct ? 'Edit Product' : 'Add New Product'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={savingProduct || uploadingImage}
                  aria-label="Close modal"
                  className="flex h-10 w-10 items-center justify-center rounded-sm text-[#6E665B] hover:bg-[#F3EFE6] hover:text-[#171512]"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 p-4 sm:p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Product Name */}
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor="prod-name">Product Name</FieldLabel>
                    <input
                      id="prod-name"
                      required
                      value={form.name}
                      onChange={(event) =>
                        updateField('name', event.target.value)
                      }
                      placeholder="e.g. Velvet Oud Supreme"
                      className={inputClass()}
                    />
                  </div>

                  {/* Brand */}
                  <div>
                    <FieldLabel htmlFor="prod-brand">
                      Brand / Collection
                    </FieldLabel>
                    <input
                      id="prod-brand"
                      value={form.brand}
                      onChange={(event) =>
                        updateField('brand', event.target.value)
                      }
                      placeholder="e.g. Lattafa"
                      className={inputClass()}
                    />
                  </div>

                  {/* Price */}
                  <div>
                    <FieldLabel htmlFor="prod-price">
                      Selling Price (₦)
                    </FieldLabel>
                    <input
                      id="prod-price"
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={(event) =>
                        updateField('price', event.target.value)
                      }
                      placeholder="35000"
                      className={inputClass()}
                    />
                  </div>

                  {/* Old Price */}
                  <div>
                    <FieldLabel htmlFor="prod-old-price">
                      Previous Price (₦)
                    </FieldLabel>
                    <input
                      id="prod-old-price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.oldPrice}
                      onChange={(event) =>
                        updateField('oldPrice', event.target.value)
                      }
                      placeholder="Optional"
                      className={inputClass()}
                    />
                  </div>

                  {/* Product Status */}
                  <div>
                    <FieldLabel htmlFor="prod-status">
                      Publication Status
                    </FieldLabel>
                    <select
                      id="prod-status"
                      value={form.status}
                      onChange={(event) =>
                        updateField('status', event.target.value)
                      }
                      className={inputClass()}
                    >
                      <option value="publish">Published</option>
                      <option value="draft">Save as Draft</option>
                    </select>
                  </div>

                  {/* Product Categories */}
                  <div className="sm:col-span-2">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]">
                          Product Categories
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#8E8375]">
                          Select one or more product types.
                        </p>
                      </div>
                      <span className="text-[10px] tabular-nums text-[#9A7A48]">
                        {form.categories.length} selected
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] p-3 sm:grid-cols-3">
                      {(activeCategories.length
                        ? activeCategories
                        : DEFAULT_PRODUCT_TYPES.map((name) => ({
                            name,
                            slug: name.toLowerCase().replace(/\s+/g, '-'),
                          }))
                      ).map((category) => {
                        const checked = form.categories.includes(category.slug)

                        return (
                          <label
                            key={category.slug}
                            className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-sm border px-2.5 py-2 text-[11px] transition-colors ${
                              checked
                                ? 'border-[#B18B50] bg-[#F4EFE4] text-[#171512]'
                                : 'border-[#E6DFD1] bg-[#FCFBF8] text-[#5C5347] hover:border-[#C9B38C]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCategory(category.slug)}
                              className="h-3.5 w-3.5 accent-[#9A7A48]"
                            />
                            <span>{category.name}</span>
                          </label>
                        )
                      })}
                    </div>

                    {loadingCategories && (
                      <p className="mt-2 text-[10px] text-[#8E8375]">
                        Loading categories...
                      </p>
                    )}
                    {!loadingCategories && activeCategories.length === 0 && (
                      <p className="mt-2 text-[10px] text-amber-700">
                        Default product types are displayed. Refresh categories
                        if they are not appearing in WooCommerce.
                      </p>
                    )}
                  </div>

                  {/* Add Category */}
                  <div className="sm:col-span-2">
                    <div className="rounded-sm border border-[#E6DFD1] bg-[#FBF9F5] p-3">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8E8375]">
                        Create a Product Category
                      </p>
                      <div className="flex gap-2">
                        <input
                          value={newCategoryName}
                          onChange={(event) =>
                            setNewCategoryName(event.target.value)
                          }
                          placeholder="e.g. Perfume Oils"
                          className="h-10 min-w-0 flex-1 rounded-sm border border-[#E2DACB] bg-[#FCFBF8] px-3 text-base outline-none focus:border-[#B18B50] sm:text-[12px]"
                        />
                        <button
                          type="button"
                          onClick={handleCreateCategory}
                          disabled={
                            creatingCategory || !newCategoryName.trim()
                          }
                          style={{
                            backgroundColor: '#171512',
                            color: '#E8D5B2',
                          }}
                          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-sm px-3 text-[9.5px] font-semibold uppercase tracking-wider disabled:opacity-50"
                        >
                          <Plus size={13} style={{ color: '#E8D5B2' }} />
                          <span style={{ color: '#E8D5B2' }}>
                            {creatingCategory ? 'Adding...' : 'Add'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Scent Family */}
                  <div>
                    <FieldLabel htmlFor="prod-family">
                      Fragrance Family
                    </FieldLabel>
                    <select
                      id="prod-family"
                      value={form.scentFamily}
                      onChange={(event) =>
                        updateField('scentFamily', event.target.value)
                      }
                      className={inputClass()}
                    >
                      <option value="">Select family</option>
                      {scentFamilyOptions.map((family) => (
                        <option key={family} value={family}>
                          {family}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Size */}
                  <div>
                    <FieldLabel htmlFor="prod-size">Bottle Size</FieldLabel>
                    <input
                      id="prod-size"
                      value={form.size || ''}
                      onChange={(event) =>
                        updateField('size', event.target.value)
                      }
                      placeholder="e.g. 100ml, 50ml, 10ml"
                      className={inputClass()}
                    />
                  </div>

                  {/* Concentration */}
                  <div>
                    <FieldLabel htmlFor="prod-concentration">
                      Concentration / Format
                    </FieldLabel>
                    <select
                      id="prod-concentration"
                      value={form.concentration || ''}
                      onChange={(event) =>
                        updateField('concentration', event.target.value)
                      }
                      className={inputClass()}
                    >
                      <option value="">Select concentration</option>
                      {CONCENTRATION_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Availability */}
                  <div>
                    <FieldLabel htmlFor="prod-stock">Availability</FieldLabel>
                    <select
                      id="prod-stock"
                      value={form.inStock ? 'true' : 'false'}
                      onChange={(event) =>
                        updateField('inStock', event.target.value === 'true')
                      }
                      className={inputClass()}
                    >
                      <option value="true">Available</option>
                      <option value="false">Out of stock</option>
                    </select>
                  </div>

                  {/* Notes */}
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor="prod-notes">
                      Scent Notes (comma separated)
                    </FieldLabel>
                    <input
                      id="prod-notes"
                      value={form.notesText || ''}
                      onChange={(event) =>
                        updateField('notesText', event.target.value)
                      }
                      placeholder="e.g. Oud, Rose, Saffron, Warm Amber"
                      className={inputClass()}
                    />
                  </div>

                  {/* Description */}
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor="prod-desc">
                      Product Description
                    </FieldLabel>
                    <textarea
                      id="prod-desc"
                      rows="4"
                      value={form.description || ''}
                      onChange={(event) =>
                        updateField('description', event.target.value)
                      }
                      placeholder="Describe this product..."
                      className="w-full resize-y rounded-sm border border-[#E2DACB] bg-[#F8F6F1] p-3.5 text-base text-[#171512] outline-none focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    />
                  </div>

                  {/* Image Upload */}
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor="prod-image">Product Image</FieldLabel>
                    <div className="flex flex-col gap-3 rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] p-3 sm:flex-row sm:items-center">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-[#E2DACB] bg-[#F4EFE4]">
                        {form.image ? (
                          <img
                            src={form.image}
                            alt="Product preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImagePlus className="text-[#9A7A48]" size={22} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <input
                          id="prod-image"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleImageUpload}
                          disabled={uploadingImage || savingProduct}
                          className="block w-full text-[11px] text-[#5C5347] file:mr-3 file:rounded-sm file:border-0 file:bg-[#171512] file:px-3 file:py-2.5 file:text-[10px] file:font-semibold file:uppercase file:tracking-[0.12em] file:text-[#E8D5B2] hover:file:bg-[#9A7A48] disabled:opacity-60"
                        />
                        <p className="mt-2 text-[10.5px] leading-relaxed text-[#8E8375]">
                          {uploadingImage
                            ? 'Uploading image to WordPress...'
                            : form.image
                              ? 'Image uploaded. Upload another file to replace it.'
                              : 'JPG, PNG or WebP. Maximum file size: 5MB.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Merchandising Flags */}
                  <div className="grid grid-cols-1 gap-3 rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] p-4 sm:col-span-2 sm:grid-cols-3">
                    <label className="flex min-h-[32px] cursor-pointer items-center gap-2 text-[12px] text-[#4B4339]">
                      <input
                        type="checkbox"
                        checked={Boolean(form.featured)}
                        onChange={(event) =>
                          updateField('featured', event.target.checked)
                        }
                        className="h-4 w-4 accent-[#9A7A48]"
                      />
                      Featured product
                    </label>

                    <label className="flex min-h-[32px] cursor-pointer items-center gap-2 text-[12px] text-[#4B4339]">
                      <input
                        type="checkbox"
                        checked={Boolean(form.bestseller)}
                        onChange={(event) =>
                          updateField('bestseller', event.target.checked)
                        }
                        className="h-4 w-4 accent-[#9A7A48]"
                      />
                      Bestseller
                    </label>

                    <label className="flex min-h-[32px] cursor-pointer items-center gap-2 text-[12px] text-[#4B4339]">
                      <input
                        type="checkbox"
                        checked={Boolean(form.isNew)}
                        onChange={(event) =>
                          updateField('isNew', event.target.checked)
                        }
                        className="h-4 w-4 accent-[#9A7A48]"
                      />
                      New arrival
                    </label>
                  </div>
                </div>

                {/* Form Footer */}
                <div className="flex flex-col-reverse gap-2.5 border-t border-[#EAE4DA] pt-4 sm:flex-row sm:justify-end sm:pt-5">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={savingProduct || uploadingImage}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-[#DDD4C6] bg-[#FCFBF8] px-5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#5C5347] hover:border-[#B18B50] hover:text-[#171512] sm:min-h-[40px]"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingProduct || uploadingImage}
                    onMouseEnter={() => setIsSubmitBtnHovered(true)}
                    onMouseLeave={() => setIsSubmitBtnHovered(false)}
                    onFocus={() => setIsSubmitBtnHovered(true)}
                    onBlur={() => setIsSubmitBtnHovered(false)}
                    style={{
                      backgroundColor: isSubmitBtnHovered
                        ? '#B18B50'
                        : '#171512',
                      color: isSubmitBtnHovered ? '#171512' : '#E8D5B2',
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-sm px-6 py-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[40px]"
                  >
                    <span
                      style={{
                        color: isSubmitBtnHovered ? '#171512' : '#E8D5B2',
                      }}
                    >
                      {savingProduct
                        ? 'Saving...'
                        : editingProduct
                          ? 'Save Changes'
                          : form.status === 'draft'
                            ? 'Save Draft'
                            : 'Publish Product'}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
