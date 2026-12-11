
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
} from 'lucide-react'
import { toast } from 'sonner'

import { useAdminAuth } from '../context/AdminAuthContext'

import {
  scentFamilies,
  formatPrice,
} from '../data/mockData'

const API_URL =
  'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=85'

const FAMILY_OPTIONS = scentFamilies.filter(
  (family) => family !== 'All'
)

const emptyProduct = {
  name: '',
  brand: '',
  category: 'unisex',
  scentFamily: FAMILY_OPTIONS[0] || 'Oud & Oriental',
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
}

const STATUS_STYLES = {
  Available:
    'border-emerald-200 bg-emerald-50/80 text-emerald-800',
  'Out of stock':
    'border-red-200 bg-red-50/80 text-red-700',
}

const AUDIENCE_LABELS = {
  women: 'For Her',
  men: 'For Him',
  unisex: 'Unisex',
}

/* =========================================
   API HELPERS
========================================= */

async function productApiRequest(endpoint, token, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  })

  const result = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      result?.message ||
      result?.data?.message ||
      'The product request failed. Please try again.'
    )
  }

  return result
}

function normalizeProduct(product) {
  return {
    ...product,
    id: Number(product.id),
    name: product.name || '',
    brand: product.brand || '',
    category: product.category || 'unisex',
    scentFamily: product.scentFamily || '',
    price: Number(product.price || 0),
    oldPrice: product.oldPrice
      ? Number(product.oldPrice)
      : null,
    size: product.size || '',
    concentration:
      product.concentration || 'Eau de Parfum',
    description: product.description || '',
    notes: Array.isArray(product.notes)
      ? product.notes
      : [],
    image: product.image || DEFAULT_IMAGE,
    inStock: product.inStock !== false,
    featured: Boolean(product.featured),
    bestseller: Boolean(product.bestseller),
    isNew: Boolean(product.isNew),
    rating: Number(product.rating || 0),
    reviewCount: Number(product.reviewCount || 0),
  }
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

/* =========================================
   STAT CARD
========================================= */

function StatCard({
  icon: Icon,
  label,
  value,
  note,
  onClick,
  active,
}) {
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

        <span className="truncate text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8E8375] sm:text-[10px] sm:tracking-[0.14em]">
          {note}
        </span>
      </div>

      <p className="mt-3 truncate text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#7A7165] sm:mt-4 sm:text-[10.5px] sm:tracking-[0.14em]">
        {label}
      </p>

      <h3 className="mt-1 font-serif text-xl font-normal tabular-nums text-[#171512] sm:mt-1.5 sm:text-2xl">
        {value}
      </h3>
    </button>
  )
}

/* =========================================
   MAIN COMPONENT
========================================= */

export default function AdminProducts() {
  const prefersReducedMotion = useReducedMotion()
  const { admin } = useAdminAuth()

  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [savingProduct, setSavingProduct] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [productsError, setProductsError] = useState('')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [stockFilter, setStockFilter] = useState('All')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [previewProduct, setPreviewProduct] = useState(null)
  const [form, setForm] = useState(emptyProduct)
  const [menuId, setMenuId] = useState(null)

  const [isAddBtnHovered, setIsAddBtnHovered] = useState(false)
  const [isSubmitBtnHovered, setIsSubmitBtnHovered] = useState(false)

  /* =========================================
     LOAD PRODUCTS FROM WOOCOMMERCE
  ========================================= */

  const loadProducts = useCallback(async () => {
    if (!admin?.token) {
      setLoadingProducts(false)
      return
    }

    setLoadingProducts(true)
    setProductsError('')

    try {
      const result = await productApiRequest(
        '/products?include_drafts=1',
        admin.token
      )

      const loadedProducts = extractProducts(result)

      setProducts(
        loadedProducts.map(normalizeProduct)
      )
    } catch (error) {
      setProductsError(error.message)
      toast.error(error.message)
    } finally {
      setLoadingProducts(false)
    }
  }, [admin?.token])

  useEffect(() => {
    if (admin?.token) {
      loadProducts()
    } else {
      setLoadingProducts(false)
    }
  }, [admin?.token, loadProducts])

  /* =========================================
     ESCAPE KEY
  ========================================= */

  useEffect(() => {
    if (!modalOpen && !previewProduct && !menuId) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setModalOpen(false)
        setPreviewProduct(null)
        setMenuId(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [modalOpen, previewProduct, menuId])

  /* =========================================
     PRODUCT STATISTICS
  ========================================= */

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

  /* =========================================
     FILTER PRODUCTS
  ========================================= */

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()

    return products.filter((product) => {
      const matchesSearch =
        !q ||
        product.name?.toLowerCase().includes(q) ||
        product.brand?.toLowerCase().includes(q) ||
        product.scentFamily?.toLowerCase().includes(q) ||
        product.notes?.some((note) =>
          note.toLowerCase().includes(q)
        )

      const matchesFamily =
        categoryFilter === 'All' ||
        product.scentFamily === categoryFilter

      const matchesStock =
        stockFilter === 'All' ||
        (stockFilter === 'Available' && product.inStock) ||
        (stockFilter === 'Out of stock' && !product.inStock) ||
        (stockFilter === 'Featured' && product.featured)

      return matchesSearch && matchesFamily && matchesStock
    })
  }, [products, search, categoryFilter, stockFilter])

  const formatProductPrice = (price) => {
    if (typeof formatPrice === 'function') {
      return formatPrice(price)
    }

    return `₦${Number(price || 0).toLocaleString('en-NG')}`
  }

  /* =========================================
     MODAL FUNCTIONS
  ========================================= */

  const openAddModal = () => {
    setMenuId(null)
    setEditingProduct(null)
    setForm({ ...emptyProduct })
    setModalOpen(true)
  }

  const openEditModal = (product) => {
    setMenuId(null)
    setEditingProduct(product)

    setForm({
      ...emptyProduct,
      ...product,
      category: product.category || 'unisex',
      scentFamily:
        product.scentFamily ||
        FAMILY_OPTIONS[0] ||
        'Oud & Oriental',
      price: product.price ?? '',
      oldPrice: product.oldPrice ?? '',
      notesText: Array.isArray(product.notes)
        ? product.notes.join(', ')
        : '',
    })

    setModalOpen(true)
  }

  const closeModal = () => {
    if (savingProduct || uploadingImage) return

    setModalOpen(false)
    setEditingProduct(null)
    setForm({ ...emptyProduct })
  }

  /* =========================================
     UPLOAD PRODUCT IMAGE
  ========================================= */

  const handleImageUpload = async (event) => {
    const input = event.target
    const file = input.files?.[0]

    if (!file) return

    if (!admin?.token) {
      toast.error('Your admin session is unavailable. Please log in again.')
      input.value = ''
      return
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    if (!allowedTypes.includes(file.type)) {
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
      const response = await fetch(`${API_URL}/media`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${admin.token}`,
        },
        body: formData,
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          result?.message ||
          result?.data?.message ||
          'The image could not be uploaded. Please try again.'
        )
      }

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

  /* =========================================
     CREATE / UPDATE PRODUCT
  ========================================= */

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!admin?.token) {
      toast.error(
        'Your admin session is unavailable. Please log in again.'
      )
      return
    }

    if (!form.name.trim() || !form.brand.trim()) {
      toast.error('Please enter the product name and brand.')
      return
    }

    const parsedNotes = (form.notesText || '')
      .split(',')
      .map((note) => note.trim())
      .filter(Boolean)

    const numericPrice = Number(form.price) || 0

    const numericOldPrice =
      form.oldPrice !== '' && form.oldPrice !== null
        ? Number(form.oldPrice)
        : null

    const productData = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category,
      scentFamily: form.scentFamily,
      price: numericPrice,
      oldPrice:
        numericOldPrice && numericOldPrice > numericPrice
          ? numericOldPrice
          : null,
      size: form.size,
      concentration: form.concentration,
      description: form.description,
      notes:
        parsedNotes.length > 0
          ? parsedNotes
          : ['Warm Amber', 'Musk'],
      // The API attaches WordPress Media Library images by attachment ID.
      // Omit imageId when editing unless a new image was uploaded.
      ...(form.imageId ? { imageId: Number(form.imageId) } : {}),
      inStock: Boolean(form.inStock),
      featured: Boolean(form.featured),
      bestseller: Boolean(form.bestseller),
      isNew: Boolean(form.isNew),
      rating: editingProduct?.rating || 4.8,
      reviewCount: editingProduct?.reviewCount || 0,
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

        const savedProduct = normalizeProduct({
          ...productData,
          ...extractProduct(result),
          id: editingProduct.id,
        })

        setProducts((current) =>
          current.map((product) =>
            product.id === editingProduct.id
              ? savedProduct
              : product
          )
        )

        setPreviewProduct((current) =>
          current?.id === editingProduct.id
            ? savedProduct
            : current
        )

        toast.success('Product updated successfully.')
      } else {
        const result = await productApiRequest(
          '/products',
          admin.token,
          {
            method: 'POST',
            body: JSON.stringify(productData),
          }
        )

        const savedProduct = normalizeProduct(
          extractProduct(result)
        )

        if (!savedProduct.id) {
          throw new Error(
            'Product was saved, but the API did not return its ID. Refresh the catalogue.'
          )
        }

        setProducts((current) => [
          savedProduct,
          ...current,
        ])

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

  /* =========================================
     TOGGLE STOCK STATUS
  ========================================= */

  const toggleStockStatus = async (id) => {
    if (!admin?.token) {
      toast.error('Please log in again.')
      return
    }

    const product = products.find(
      (item) => item.id === id
    )

    if (!product) return

    setMenuId(null)

    const newStockStatus = !product.inStock

    try {
      const result = await productApiRequest(
        `/products/${id}`,
        admin.token,
        {
          method: 'PUT',
          body: JSON.stringify({
            ...product,
            inStock: newStockStatus,
          }),
        }
      )

      const updatedProduct = normalizeProduct({
        ...product,
        ...extractProduct(result),
        id: product.id,
        inStock: newStockStatus,
      })

      setProducts((current) =>
        current.map((item) =>
          item.id === id ? updatedProduct : item
        )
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

  /* =========================================
     DELETE PRODUCT
  ========================================= */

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
      await productApiRequest(
        `/products/${id}`,
        admin.token,
        {
          method: 'DELETE',
        }
      )

      setProducts((current) =>
        current.filter((product) => product.id !== id)
      )

      setPreviewProduct((current) =>
        current?.id === id ? null : current
      )

      toast.success('Product deleted successfully.')
    } catch (error) {
      toast.error(error.message)
    }
  }

  /* =========================================
     FORM FIELD UPDATER
  ========================================= */

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categoryFilter !== 'All' ||
    stockFilter !== 'All'

  /* =========================================
     RENDER
  ========================================= */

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
            Curate affordable scents, scent families, and availability across your catalogue.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          onMouseEnter={() => setIsAddBtnHovered(true)}
          onMouseLeave={() => setIsAddBtnHovered(false)}
          onFocus={() => setIsAddBtnHovered(true)}
          onBlur={() => setIsAddBtnHovered(false)}
          style={{
            backgroundColor: isAddBtnHovered
              ? '#B18B50'
              : '#171512',
            color: isAddBtnHovered
              ? '#171512'
              : '#E8D5B2',
          }}
          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-sm px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 sm:min-h-[42px] sm:w-auto"
        >
          <Plus
            size={15}
            strokeWidth={2}
            style={{
              color: isAddBtnHovered
                ? '#171512'
                : '#E8D5B2',
            }}
          />

          <span
            style={{
              color: isAddBtnHovered
                ? '#171512'
                : '#E8D5B2',
            }}
          >
            Add Product
          </span>
        </button>
      </div>

      {/* Statistics */}

      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4">
        <StatCard
          icon={Package}
          label="Total Products"
          value={products.length}
          note="All Scents"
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
              prev === 'Out of stock'
                ? 'All'
                : 'Out of stock'
            )
          }
        />

        <StatCard
          icon={Layers3}
          label="Featured Scents"
          value={featuredCount}
          note="Spotlight"
          active={stockFilter === 'Featured'}
          onClick={() =>
            setStockFilter((prev) =>
              prev === 'Featured' ? 'All' : 'Featured'
            )
          }
        />
      </div>

      {/* Product Catalogue */}

      <div className="rounded-sm border border-[#E6DFD1] bg-[#FCFBF8]">

        {/* Toolbar */}

        <div className="flex flex-col gap-3.5 border-b border-[#EAE4DA] p-4 sm:gap-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-serif text-lg font-normal text-[#171512] sm:text-xl">
              Product Catalogue
            </h3>

            <p className="mt-0.5 text-[11px] tabular-nums text-[#6E665B]">
              {filteredProducts.length} fragrance(s) shown
              {stockFilter !== 'All'
                ? ` · Filter: ${stockFilter}`
                : ''}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">

            {/* Search */}

            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8375]"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search scent, brand, note..."
                aria-label="Search products"
                className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] pl-9 pr-3 text-base text-[#171512] placeholder-[#9C907E] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:h-10 sm:w-60 sm:text-[11.5px]"
              />
            </div>

            {/* Family Filter */}

            <div className="flex gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Filter
                  size={13}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9A7A48]"
                />

                <select
                  value={categoryFilter}
                  onChange={(event) =>
                    setCategoryFilter(event.target.value)
                  }
                  aria-label="Filter by fragrance family"
                  className="h-11 w-full appearance-none rounded-sm border border-[#E2DACB] bg-[#F8F6F1] pl-8.5 pr-8 text-base font-medium text-[#4B4339] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:h-10 sm:w-48 sm:text-[11.5px]"
                >
                  <option value="All">All families</option>

                  {FAMILY_OPTIONS.map((family) => (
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

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setCategoryFilter('All')
                    setStockFilter('All')
                  }}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E665B] transition-colors hover:border-[#B18B50] hover:text-[#171512] sm:h-10"
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Loading State */}

        {loadingProducts && (
          <div className="flex flex-col items-center justify-center gap-3 px-4 py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E6DFD1] border-t-[#B18B50]" />

            <p className="text-[11px] text-[#8E8375]">
              Loading your WooCommerce catalogue...
            </p>
          </div>
        )}

        {/* Error State */}

        {!loadingProducts && productsError && (
          <div className="px-4 py-12 text-center">
            <AlertTriangle
              className="mx-auto text-red-500"
              size={26}
            />

            <p className="mt-3 font-serif text-lg text-[#171512]">
              Could not load products
            </p>

            <p className="mt-1 text-[11.5px] text-[#6E665B]">
              {productsError}
            </p>

            <button
              type="button"
              onClick={loadProducts}
              className="mt-4 rounded-sm bg-[#171512] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#E8D5B2]"
            >
              Try again
            </button>
          </div>
        )}

        {/* Mobile Product Cards */}

        <div
          className={`divide-y divide-[#EAE4DA] md:hidden ${
            loadingProducts || productsError
              ? 'hidden'
              : ''
          }`}
        >
          {filteredProducts.map((product) => {
            const isMenuOpen = menuId === product.id

            return (
              <div
                key={product.id}
                className="space-y-3 p-4"
              >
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
                        <p className="truncate font-serif text-[16px] font-normal text-[#171512]">
                          {product.name}
                        </p>

                        <p className="mt-0.5 truncate text-[11px] text-[#6E665B]">
                          {product.brand}
                          {product.size
                            ? ` · ${product.size}`
                            : ''}
                        </p>
                      </div>

                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setMenuId(
                              isMenuOpen ? null : product.id
                            )
                          }
                          aria-label={`More actions for ${product.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] text-[#5C5347]"
                        >
                          <MoreHorizontal size={16} />
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 top-10 z-20 w-44 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-1 text-left shadow-xl">
                            <button
                              type="button"
                              onClick={() =>
                                openEditModal(product)
                              }
                              className="flex w-full items-center gap-2 rounded-sm px-3 py-2.5 text-[12px] text-[#4B4339] hover:bg-[#F3EFE6]"
                            >
                              <Pencil
                                size={14}
                                className="text-[#9A7A48]"
                              />
                              <span>Edit product</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                toggleStockStatus(product.id)
                              }
                              className="flex w-full items-center gap-2 rounded-sm px-3 py-2.5 text-[12px] text-[#4B4339] hover:bg-[#F3EFE6]"
                            >
                              <CheckCircle2
                                size={14}
                                className="text-[#9A7A48]"
                              />

                              <span>
                                {product.inStock
                                  ? 'Mark out of stock'
                                  : 'Mark available'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                deleteProduct(product.id)
                              }
                              className="flex w-full items-center gap-2 rounded-sm px-3 py-2.5 text-[12px] text-red-700 hover:bg-red-50"
                            >
                              <Trash2 size={14} />
                              <span>Delete product</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <span className="text-[12.5px] font-semibold tabular-nums text-[#171512]">
                        {formatProductPrice(product.price)}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          toggleStockStatus(product.id)
                        }
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-medium ${
                          product.inStock
                            ? STATUS_STYLES.Available
                            : STATUS_STYLES['Out of stock']
                        }`}
                      >
                        {product.inStock
                          ? 'Available'
                          : 'Out of stock'}
                      </button>

                      {product.featured && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#9A7A48]">
                          <Sparkles size={10} />
                          Featured
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#F2EDE4] pt-2.5 text-[11px] text-[#6E665B]">
                  <span>
                    {AUDIENCE_LABELS[product.category] ||
                      product.category ||
                      'Unisex'}{' '}
                    · {product.scentFamily || '—'}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setPreviewProduct(product)
                    }
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#171512]"
                  >
                    <Eye
                      size={13}
                      className="text-[#9A7A48]"
                    />
                    <span>Inspect</span>
                  </button>
                </div>
              </div>
            )
          })}

          {filteredProducts.length === 0 && (
            <div className="px-4 py-14 text-center">
              <Package
                className="mx-auto text-[#C8B99F]"
                size={28}
              />

              <p className="mt-3 font-serif text-lg text-[#171512]">
                No products found
              </p>

              <p className="mt-1 text-[11.5px] text-[#6E665B]">
                Try clearing a filter or add a new fragrance.
              </p>
            </div>
          )}
        </div>

        {/* Desktop Table */}

        <div
          className={`hidden overflow-x-auto md:block ${
            loadingProducts || productsError
              ? 'hidden'
              : ''
          }`}
        >
          <table className="w-full min-w-[880px] text-left">
            <thead>
              <tr className="border-b border-[#EFEAE0] bg-[#F8F6F1] text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#8E8375]">
                <th className="px-5 py-3.5">Fragrance</th>
                <th className="px-5 py-3.5">Audience</th>
                <th className="px-5 py-3.5">Fragrance Family</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Availability</th>
                <th className="px-5 py-3.5">Featured</th>
                <th className="px-5 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F2EDE4]">
              {filteredProducts.map((product) => (
                <tr
                  key={product.id}
                  className="transition-colors hover:bg-[#FAF8F3]"
                >
                  {/* Product */}

                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={product.image || DEFAULT_IMAGE}
                        alt={product.name}
                        loading="lazy"
                        className="h-12 w-12 shrink-0 rounded-sm border border-[#E8E1D5] bg-[#F4EFE4] object-cover"
                      />

                      <div className="min-w-0">
                        <p className="truncate font-serif text-[15px] font-normal text-[#171512]">
                          {product.name}
                        </p>

                        <p className="mt-0.5 truncate text-[11px] text-[#6E665B]">
                          {product.brand}
                          {product.size
                            ? ` · ${product.size}`
                            : ''}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Audience */}

                  <td className="px-5 py-3.5 text-[12px] text-[#5C5347]">
                    {AUDIENCE_LABELS[product.category] ||
                      product.category ||
                      'Unisex'}
                  </td>

                  {/* Family */}

                  <td className="px-5 py-3.5 text-[12px] text-[#5C5347]">
                    {product.scentFamily || '—'}
                  </td>

                  {/* Price */}

                  <td className="px-5 py-3.5">
                    <p className="text-[12px] font-semibold tabular-nums text-[#171512]">
                      {formatProductPrice(product.price)}
                    </p>

                    {product.oldPrice &&
                      product.oldPrice > product.price && (
                        <p className="text-[10.5px] tabular-nums text-[#9C907E] line-through">
                          {formatProductPrice(product.oldPrice)}
                        </p>
                      )}
                  </td>

                  {/* Availability */}

                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        toggleStockStatus(product.id)
                      }
                      title="Click to toggle stock status"
                      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-medium transition-opacity hover:opacity-85 ${
                        product.inStock
                          ? STATUS_STYLES.Available
                          : STATUS_STYLES['Out of stock']
                      }`}
                    >
                      {product.inStock
                        ? 'Available'
                        : 'Out of stock'}
                    </button>
                  </td>

                  {/* Featured */}

                  <td className="px-5 py-3.5">
                    {product.featured ? (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#9A7A48]">
                        <Sparkles size={11} />
                        Yes
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#9C907E]">
                        No
                      </span>
                    )}
                  </td>

                  {/* Actions */}

                  <td className="relative px-5 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewProduct(product)
                        }
                        aria-label={`Quick view ${product.name}`}
                        className="rounded-sm p-2 text-[#6E665B] transition-colors hover:bg-[#EFEAE0] hover:text-[#171512]"
                      >
                        <Eye size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setMenuId(
                            menuId === product.id
                              ? null
                              : product.id
                          )
                        }
                        aria-label={`More actions for ${product.name}`}
                        className="rounded-sm p-2 text-[#6E665B] transition-colors hover:bg-[#EFEAE0] hover:text-[#171512]"
                      >
                        <MoreHorizontal size={17} />
                      </button>
                    </div>

                    {menuId === product.id && (
                      <div className="absolute right-6 top-12 z-20 w-44 rounded-sm border border-[#E6DFD1] bg-[#FCFBF8] p-1 text-left shadow-xl">
                        <button
                          type="button"
                          onClick={() =>
                            openEditModal(product)
                          }
                          className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-[11.5px] text-[#4B4339] transition-colors hover:bg-[#F3EFE6] hover:text-[#171512]"
                        >
                          <Pencil
                            size={14}
                            className="text-[#9A7A48]"
                          />
                          <span>Edit product</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            toggleStockStatus(product.id)
                          }
                          className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-[11.5px] text-[#4B4339] transition-colors hover:bg-[#F3EFE6] hover:text-[#171512]"
                        >
                          <CheckCircle2
                            size={14}
                            className="text-[#9A7A48]"
                          />

                          <span>
                            {product.inStock
                              ? 'Mark out of stock'
                              : 'Mark available'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            deleteProduct(product.id)
                          }
                          className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-[11.5px] text-red-700 transition-colors hover:bg-red-50"
                        >
                          <Trash2 size={14} />
                          <span>Delete product</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}

              {filteredProducts.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-16 text-center"
                  >
                    <Package
                      className="mx-auto text-[#C8B99F]"
                      size={28}
                    />

                    <p className="mt-3 font-serif text-lg text-[#171512]">
                      No products found
                    </p>

                    <p className="mt-1 text-[11.5px] text-[#6E665B]">
                      Try clearing a filter or add a new fragrance to the catalogue.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Catalogue Footer */}

        <div className="border-t border-[#EAE4DA] bg-[#FBF9F5] px-4 py-3.5 sm:px-5">
          <p className="text-[10.5px] tabular-nums text-[#8E8375]">
            Showing {filteredProducts.length} of {products.length} fragrances
          </p>
        </div>
      </div>

      {/* =====================================
          QUICK VIEW DRAWER
      ===================================== */}

      <AnimatePresence>
        {previewProduct && (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.2 }
              }
              onClick={() => setPreviewProduct(null)}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
              aria-label="Close product preview"
            />

            <motion.aside
              initial={
                prefersReducedMotion
                  ? false
                  : { x: '100%' }
              }
              animate={{ x: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { x: '100%' }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      type: 'spring',
                      damping: 30,
                      stiffness: 260,
                    }
              }
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col border-l border-[#E6DFD1] bg-[#FCFBF8] text-[#171512] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#EAE4DA] bg-[#FFFEFC] px-5 py-4 sm:px-6 sm:py-5">
                <div className="min-w-0">
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    Fragrance Spec
                  </p>

                  <h3 className="mt-1 truncate font-serif text-xl font-normal text-[#171512]">
                    {previewProduct.name}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewProduct(null)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#E6DFD1] text-[#6E665B] transition-colors hover:border-[#B18B50] hover:text-[#171512] sm:h-9 sm:w-9"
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
                      {previewProduct.brand}
                    </p>

                    <p className="mt-0.5 text-[12px] text-[#6E665B]">
                      {previewProduct.concentration || 'Eau de Parfum'} ·{' '}
                      {previewProduct.size || '100ml'}
                    </p>
                  </div>

                  <p className="shrink-0 font-serif text-2xl font-normal tabular-nums text-[#171512]">
                    {formatProductPrice(previewProduct.price)}
                  </p>
                </div>

                <p className="text-[12.5px] leading-relaxed text-[#5C5347]">
                  {previewProduct.description}
                </p>

                {Array.isArray(previewProduct.notes) &&
                  previewProduct.notes.length > 0 && (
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
              </div>

              <div className="flex gap-3 border-t border-[#EAE4DA] bg-[#FFFEFC] p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => {
                    const target = previewProduct
                    setPreviewProduct(null)
                    openEditModal(target)
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-sm bg-[#171512] text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#E8D5B2] transition-colors hover:bg-[#B18B50] hover:text-[#171512]"
                >
                  <Pencil size={13} />
                  <span>Edit Fragrance</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* =====================================
          ADD / EDIT PRODUCT MODAL
      ===================================== */}

      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4">
            <motion.div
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
              className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-md border border-[#E6DFD1] bg-[#FCFBF8] text-[#171512] shadow-2xl sm:max-h-[90vh] sm:rounded-sm"
            >

              {/* Modal Header */}

              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EAE4DA] bg-[#FFFEFC] px-4 py-4 sm:px-6">
                <div>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9A7A48]">
                    Catalogue Editor
                  </p>

                  <h2 className="mt-0.5 font-serif text-xl font-normal text-[#171512]">
                    {editingProduct
                      ? 'Edit Fragrance'
                      : 'Add New Fragrance'}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={savingProduct || uploadingImage}
                  aria-label="Close modal"
                  className="flex h-10 w-10 items-center justify-center rounded-sm text-[#6E665B] transition-colors hover:bg-[#F3EFE6] hover:text-[#171512] sm:h-9 sm:w-9"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form */}

              <form
                onSubmit={handleSubmit}
                className="space-y-4 p-4 sm:space-y-5 sm:p-6"
              >
                <div className="grid gap-4 sm:grid-cols-2">

                  {/* Product Name */}

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prod-name"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Fragrance Name
                    </label>

                    <input
                      id="prod-name"
                      required
                      value={form.name}
                      onChange={(event) =>
                        updateField('name', event.target.value)
                      }
                      placeholder="e.g. Velvet Oud Supreme"
                      className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    />
                  </div>

                  {/* Brand */}

                  <div>
                    <label
                      htmlFor="prod-brand"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Collection / Brand
                    </label>

                    <input
                      id="prod-brand"
                      required
                      value={form.brand}
                      onChange={(event) =>
                        updateField('brand', event.target.value)
                      }
                      placeholder="e.g. Royal Oud Collection"
                      className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    />
                  </div>

                  {/* Price */}

                  <div>
                    <label
                      htmlFor="prod-price"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Price (₦)
                    </label>

                    <input
                      id="prod-price"
                      required
                      type="number"
                      min="0"
                      value={form.price}
                      onChange={(event) =>
                        updateField('price', event.target.value)
                      }
                      placeholder="35000"
                      className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    />
                  </div>

                  {/* Old Price */}

                  <div>
                    <label
                      htmlFor="prod-old-price"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Previous Price (₦)
                    </label>

                    <input
                      id="prod-old-price"
                      type="number"
                      min="0"
                      value={form.oldPrice}
                      onChange={(event) =>
                        updateField('oldPrice', event.target.value)
                      }
                      placeholder="Optional"
                      className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    />
                  </div>

                  {/* Audience */}

                  <div>
                    <label
                      htmlFor="prod-audience"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Audience
                    </label>

                    <select
                      id="prod-audience"
                      value={form.category}
                      onChange={(event) =>
                        updateField('category', event.target.value)
                      }
                      className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    >
                      <option value="women">For Her</option>
                      <option value="men">For Him</option>
                      <option value="unisex">Unisex</option>
                    </select>
                  </div>

                  {/* Scent Family */}

                  <div>
                    <label
                      htmlFor="prod-family"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Fragrance Family
                    </label>

                    <select
                      id="prod-family"
                      value={form.scentFamily}
                      onChange={(event) =>
                        updateField('scentFamily', event.target.value)
                      }
                      className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    >
                      {FAMILY_OPTIONS.map((family) => (
                        <option key={family} value={family}>
                          {family}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Size */}

                  <div>
                    <label
                      htmlFor="prod-size"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Bottle Size
                    </label>

                    <input
                      id="prod-size"
                      value={form.size || ''}
                      onChange={(event) =>
                        updateField('size', event.target.value)
                      }
                      placeholder="100ml"
                      className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    />
                  </div>

                  {/* Concentration */}

                  <div>
                    <label
                      htmlFor="prod-concentration"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Concentration
                    </label>

                    <select
                      id="prod-concentration"
                      value={form.concentration || 'Eau de Parfum'}
                      onChange={(event) =>
                        updateField('concentration', event.target.value)
                      }
                      className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    >
                      <option value="Eau de Parfum">Eau de Parfum</option>
                      <option value="Eau de Toilette">Eau de Toilette</option>
                      <option value="Extrait de Parfum">Extrait de Parfum</option>
                      <option value="Eau de Cologne">Eau de Cologne</option>
                      <option value="Parfum">Parfum</option>
                    </select>
                  </div>

                  {/* Availability */}

                  <div>
                    <label
                      htmlFor="prod-stock"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Availability
                    </label>

                    <select
                      id="prod-stock"
                      value={form.inStock ? 'true' : 'false'}
                      onChange={(event) =>
                        updateField(
                          'inStock',
                          event.target.value === 'true'
                        )
                      }
                      className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    >
                      <option value="true">Available</option>
                      <option value="false">Out of stock</option>
                    </select>
                  </div>

                  {/* Scent Notes */}

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prod-notes"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Scent Notes (comma separated)
                    </label>

                    <input
                      id="prod-notes"
                      value={form.notesText || ''}
                      onChange={(event) =>
                        updateField('notesText', event.target.value)
                      }
                      placeholder="e.g. Aged Oud, Damascus Rose, Saffron, Warm Amber"
                      className="h-11 w-full rounded-sm border border-[#E2DACB] bg-[#F8F6F1] px-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    />
                  </div>

                  {/* Description */}

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prod-desc"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Description
                    </label>

                    <textarea
                      id="prod-desc"
                      rows="3"
                      value={form.description || ''}
                      onChange={(event) =>
                        updateField(
                          'description',
                          event.target.value
                        )
                      }
                      placeholder="Describe the opening, heart, and dry-down of this fragrance..."
                      className="w-full resize-none rounded-sm border border-[#E2DACB] bg-[#F8F6F1] p-3.5 text-base text-[#171512] outline-none transition-colors focus:border-[#B18B50] focus:bg-[#FFFEFC] sm:text-[12.5px]"
                    />
                  </div>

                  {/* Product Image Upload */}

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prod-image"
                      className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C5347]"
                    >
                      Product Image
                    </label>

                    <div className="flex flex-col gap-3 rounded-sm border border-[#E6DFD1] bg-[#F8F6F1] p-3 sm:flex-row sm:items-center">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-[#E2DACB] bg-[#F4EFE4]">
                        {form.image ? (
                          <img
                            src={form.image}
                            alt="Product preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImagePlus
                            className="text-[#9A7A48]"
                            size={22}
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <input
                          id="prod-image"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleImageUpload}
                          disabled={uploadingImage || savingProduct}
                          className="block w-full text-[11px] text-[#5C5347] file:mr-3 file:rounded-sm file:border-0 file:bg-[#171512] file:px-3 file:py-2.5 file:text-[10px] file:font-semibold file:uppercase file:tracking-[0.12em] file:text-[#E8D5B2] hover:file:bg-[#9A7A48] disabled:cursor-not-allowed disabled:opacity-60"
                        />

                        <p className="mt-2 text-[10.5px] leading-relaxed text-[#8E8375]">
                          {uploadingImage
                            ? 'Uploading image to WordPress...'
                            : form.image
                              ? 'Image ready. Upload another file to replace it.'
                              : 'Upload a JPG, PNG or WebP image. Maximum file size: 5MB.'}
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
                          updateField(
                            'featured',
                            event.target.checked
                          )
                        }
                        className="h-4 w-4 accent-[#9A7A48]"
                      />
                      <span>Featured product</span>
                    </label>

                    <label className="flex min-h-[32px] cursor-pointer items-center gap-2 text-[12px] text-[#4B4339]">
                      <input
                        type="checkbox"
                        checked={Boolean(form.bestseller)}
                        onChange={(event) =>
                          updateField(
                            'bestseller',
                            event.target.checked
                          )
                        }
                        className="h-4 w-4 accent-[#9A7A48]"
                      />
                      <span>Bestseller</span>
                    </label>

                    <label className="flex min-h-[32px] cursor-pointer items-center gap-2 text-[12px] text-[#4B4339]">
                      <input
                        type="checkbox"
                        checked={Boolean(form.isNew)}
                        onChange={(event) =>
                          updateField(
                            'isNew',
                            event.target.checked
                          )
                        }
                        className="h-4 w-4 accent-[#9A7A48]"
                      />
                      <span>New arrival</span>
                    </label>
                  </div>
                </div>

                {/* Form Footer */}

                <div className="flex flex-col-reverse gap-2.5 border-t border-[#EAE4DA] pt-4 sm:flex-row sm:justify-end sm:pt-5">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={savingProduct}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-[#DDD4C6] bg-[#FCFBF8] px-5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#5C5347] transition-colors hover:border-[#B18B50] hover:text-[#171512] sm:min-h-[40px]"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingProduct || uploadingImage}
                    onMouseEnter={() =>
                      setIsSubmitBtnHovered(true)
                    }
                    onMouseLeave={() =>
                      setIsSubmitBtnHovered(false)
                    }
                    onFocus={() =>
                      setIsSubmitBtnHovered(true)
                    }
                    onBlur={() =>
                      setIsSubmitBtnHovered(false)
                    }
                    style={{
                      backgroundColor: isSubmitBtnHovered
                        ? '#B18B50'
                        : '#171512',
                      color: isSubmitBtnHovered
                        ? '#171512'
                        : '#E8D5B2',
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-sm px-6 py-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[40px]"
                  >
                    <span
                      style={{
                        color: isSubmitBtnHovered
                          ? '#171512'
                          : '#E8D5B2',
                      }}
                    >
                      {savingProduct
                        ? 'Saving...'
                        : editingProduct
                          ? 'Save changes'
                          : 'Add product'}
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
