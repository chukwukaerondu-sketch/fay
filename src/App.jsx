import { useEffect, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { HelmetProvider, Helmet } from 'react-helmet-async'
import { AnimatePresence, motion } from 'framer-motion'
import { Toaster, toast } from 'sonner'
import { LayoutDashboard } from 'lucide-react'

// Public Components
import Header from './components/Header'
import Footer from './components/Footer'
import PerfumeConcierge from './components/PerfumeConcierge'
import PageLoader from './components/PageLoader'

// Public Pages
import Home from './pages/Home'
import Shop from './pages/Shop'
import About from './pages/About'
import Contact from './pages/Contact'
import Cart from './pages/Cart'
import Wishlist from './pages/Wishlist'
import ProductDetails from './pages/ProductDetails'

// Admin Components
import AdminLayout from './admin/AdminLayout'
import AdminLogin from './admin/AdminLogin'
import AdminProtectedRoute from './admin/AdminProtectedRoute'

// Admin Pages
import Dashboard from './admin/AdminDashboard'
import Orders from './admin/AdminOrder'
import Products from './admin/AdminProducts'
import Categories from './admin/AdminCategories'
import Customers from './admin/AdminCustomer'
import Settings from './admin/AdminSettings'
import Analytics from './admin/AdminAnalytics'
// Admin Authentication
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext'
import { trackPageView } from './utils/analytics'

const ROUTE_LOADER_DURATION_MS = 1800

function isAdminPath(pathname) {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}

function RouteTransitionLoader() {
  const { pathname } = useLocation()
  const [visible, setVisible] = useState(() => !isAdminPath(pathname))

  useEffect(() => {
    if (isAdminPath(pathname)) {
      setVisible(false)
      return
    }

    setVisible(true)
    const timer = window.setTimeout(() => {
      setVisible(false)
    }, ROUTE_LOADER_DURATION_MS)

    return () => window.clearTimeout(timer)
  }, [pathname])

  useEffect(() => {
    if (!visible) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [visible])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="route-page-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[120]"
        >
          <PageLoader />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function ScrollToTop({ behavior = 'instant' }) {
  const { pathname, search, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash)
      if (target) {
        target.scrollIntoView({ behavior })
        return
      }
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior,
    })
  }, [pathname, search, hash, behavior])

  return null
}
function AnalyticsPageTracker() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    // Exclude admin pages from storefront analytics.
    if (isAdminPath(pathname)) return

    trackPageView()
  }, [pathname, search])

  return null
}

function Layout({ children }) {
  const { isAuthenticated } = useAdminAuth()
  const [isDashBtnHovered, setIsDashBtnHovered] = useState(false)

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#F8F6F1] font-sans text-[#171512] antialiased">
      {/* Admin shortcut - visible only to logged-in admin */}
      {isAuthenticated && (
        <div className="flex items-center justify-between gap-2 border-b border-[#26221C] bg-[#171512] px-3.5 py-2 sm:justify-end sm:px-5 sm:py-2.5">
          <span className="truncate text-[9.5px] font-medium uppercase tracking-[0.18em] text-[#A99A83] sm:hidden">
            Admin Session Active
          </span>

          <Link
            to="/admin"
            onMouseEnter={() => setIsDashBtnHovered(true)}
            onMouseLeave={() => setIsDashBtnHovered(false)}
            onFocus={() => setIsDashBtnHovered(true)}
            onBlur={() => setIsDashBtnHovered(false)}
            style={{
              backgroundColor: isDashBtnHovered ? '#E8D5B2' : '#C5A16D',
              color: '#171512',
            }}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-2 rounded-xs px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] transition-colors duration-200 sm:min-h-[34px] sm:px-4"
          >
            <LayoutDashboard size={14} strokeWidth={2} />
            <span>Admin Dashboard</span>
          </Link>
        </div>
      )}

      <Header />

      <main className="min-w-0 flex-1">{children}</main>

      <Footer />

      <PerfumeConcierge />
    </div>
  )
}

function AdminSessionShell() {
  const navigate = useNavigate()
  const auth = useAdminAuth()

  const handleLogout = () => {
    if (typeof auth?.logout === 'function') {
      auth.logout()
    } else if (typeof auth?.setIsAuthenticated === 'function') {
      auth.setIsAuthenticated(false)
    }

    sessionStorage.removeItem('fay_admin_authenticated')
    sessionStorage.removeItem('fay_admin_user')
    localStorage.removeItem('fay_admin_authenticated')
    localStorage.removeItem('fay_admin_user')

    toast.success('Signed out of administration.')
    navigate('/', { replace: true })
  }

  return (
    <AdminProtectedRoute>
      <AdminLayout onLogout={handleLogout} />
    </AdminProtectedRoute>
  )
}

function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <AdminAuthProvider>
          <ScrollToTop />
          <RouteTransitionLoader />
          <AnalyticsPageTracker />

          <Toaster position="top-right" richColors closeButton />

          <Routes>
            {/* =================================
                PUBLIC WEBSITE
            ================================= */}

            <Route
              path="/"
              element={
                <Layout>
                  <Helmet>
                    <title>Fay'sParfique | Affordable Scents, Swift Delivery</title>
                    <meta
                      name="description"
                      content="Discover affordable fragrances at fair prices with swift delivery at Fay'sParfique."
                    />
                  </Helmet>
                  <Home />
                </Layout>
              }
            />

            <Route
              path="/shop"
              element={
                <Layout>
                  <Helmet>
                    <title>Shop Perfumes | Fay'sParfique</title>
                    <meta
                      name="description"
                      content="Explore affordable fragrances at fair prices with swift delivery at Fay'sParfique."
                    />
                  </Helmet>
                  <Shop />
                </Layout>
              }
            />

            <Route
              path="/about"
              element={
                <Layout>
                  <Helmet>
                    <title>About Us | Fay'sParfique</title>
                  </Helmet>
                  <About />
                </Layout>
              }
            />

            <Route
              path="/contact"
              element={
                <Layout>
                  <Helmet>
                    <title>Contact | Fay'sParfique</title>
                  </Helmet>
                  <Contact />
                </Layout>
              }
            />

            <Route
              path="/cart"
              element={
                <Layout>
                  <Helmet>
                    <title>Shopping Bag | Fay'sParfique</title>
                  </Helmet>
                  <Cart />
                </Layout>
              }
            />

            <Route
              path="/wishlist"
              element={
                <Layout>
                  <Helmet>
                    <title>Wishlist | Fay'sParfique</title>
                  </Helmet>
                  <Wishlist />
                </Layout>
              }
            />

            <Route
              path="/product/:id"
              element={
                <Layout>
                  <Helmet>
                    <title>Fragrance Details | Fay'sParfique</title>
                  </Helmet>
                  <ProductDetails />
                </Layout>
              }
            />

            <Route
              path="/product/:id/:slug"
              element={
                <Layout>
                  <Helmet>
                    <title>Fragrance Details | Fay'sParfique</title>
                  </Helmet>
                  <ProductDetails />
                </Layout>
              }
            />

            {/* =================================
                ADMIN LOGIN
            ================================= */}

            <Route
              path="/admin/login"
              element={
                <>
                  <Helmet>
                    <title>Admin Sign In | Fay'sParfique</title>
                  </Helmet>
                  <AdminLogin />
                </>
              }
            />

            {/* =================================
                PROTECTED ADMIN AREA
            ================================= */}

            <Route path="/admin" element={<AdminSessionShell />}>
              <Route index element={<Dashboard />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="orders" element={<Orders />} />
              <Route path="products" element={<Products />} />
              <Route path="categories" element={<Categories />} />
              <Route path="customers" element={<Customers />} />
              <Route path="settings" element={<Settings />} />
            </Route>

            {/* =================================
                404 PAGE
            ================================= */}

            <Route
              path="*"
              element={
                <Layout>
                  <Helmet>
                    <title>Page Not Found | Fay'sParfique</title>
                  </Helmet>
                  <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-20 text-center">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#9A7A48]">
                      404
                    </p>

                    <h1 className="mt-2 font-serif text-3xl font-normal text-[#171512]">
                      Page Not Found
                    </h1>

                    <p className="mt-2 max-w-sm text-[13px] text-[#6E665B]">
                      That scent trail led somewhere else. Head back to browse
                      available fragrances.
                    </p>

                    <Link
                      to="/shop"
                      style={{ backgroundColor: '#171512', color: '#E8D5B2' }}
                      className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xs px-6 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors hover:opacity-90"
                    >
                      Back to Shop
                    </Link>
                  </div>
                </Layout>
              }
            />
          </Routes>
        </AdminAuthProvider>
      </BrowserRouter>
    </HelmetProvider>
  )
}

export default App
