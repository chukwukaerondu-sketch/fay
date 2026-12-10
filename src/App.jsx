
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { HelmetProvider, Helmet } from 'react-helmet-async'
import { Toaster } from 'sonner'

// Components
import Header from './components/Header'

// Pages
import Home from './pages/Home'
import Shop from './pages/Shop'
import About from './pages/About'
import Contact from './pages/Contact'
import Cart from './pages/Cart'
import Wishlist from './pages/Wishlist'
import ProductDetails from './pages/ProductDetails'

// Global Layout
function Layout({ children }) {
  return (
    <>
      <Header />
      {children}
    </>
  )
}

function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors />

        <Routes>
          {/* Homepage */}
          <Route
            path="/"
            element={
              <Layout>
                <Home />
              </Layout>
            }
          />

          {/* Shop */}
          <Route
            path="/shop"
            element={
              <Layout>
                <Helmet>
                  <title>Shop Luxury Perfumes | Fay'sParfique</title>
                  <meta
                    name="description"
                    content="Explore our exclusive collection of luxury fragrances."
                  />
                </Helmet>
                <Shop />
              </Layout>
            }
          />

          {/* About */}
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

          {/* Contact */}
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

          {/* Cart */}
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

          {/* Wishlist */}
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

          {/* Product Details */}
          <Route
            path="/product/:id"
            element={
              <Layout>
                <ProductDetails />
              </Layout>
            }
          />

          {/* 404 */}
          <Route
            path="*"
            element={
              <div className="min-h-screen flex items-center justify-center">
                <h1 className="text-3xl font-semibold">
                  404 - Page Not Found
                </h1>
              </div>
            }
          />
        </Routes>
      </BrowserRouter>
    </HelmetProvider>
  )
}

export default App
