
import { useState } from 'react'
import {
  Link,
  useNavigate,
  useLocation,
  Navigate,
} from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Eye,
  EyeOff,
  LockKeyhole,
  User,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  ArrowLeft,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAdminAuth } from '../context/AdminAuthContext'

function AdminLogin() {
  const prefersReducedMotion = useReducedMotion()
  const navigate = useNavigate()
  const location = useLocation()

  const { login, isAuthenticated } = useAdminAuth()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isSubmitHovered, setIsSubmitHovered] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()

    const trimmedIdentifier = identifier.trim()

    if (!trimmedIdentifier || !password) {
      toast.error('Please enter your email or username and password.')
      return
    }

    setLoading(true)

    try {
      await login(trimmedIdentifier, password)

      toast.success('Welcome back!')

      const destination = location.state?.from?.pathname || '/admin'

      navigate(destination, { replace: true })
    } catch (error) {
      toast.error(error.message || 'Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  // Redirect an already authenticated administrator.
  if (isAuthenticated) {
    return <Navigate to="/admin" replace />
  }

  return (
    <div className="grid min-h-dvh w-full grid-cols-1 overflow-x-clip bg-[#171512] font-sans text-[#F8F6F1] antialiased lg:grid-cols-12">

      {/* LEFT EDITORIAL PANEL */}

      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.08] bg-[#171512] p-10 xl:p-14 lg:col-span-6 lg:flex xl:col-span-7">

        {/* Decorative rings */}
        <div className="pointer-events-none absolute -left-32 -top-32 h-[520px] w-[520px] rounded-full border border-[#C5A16D]/12" />

        <div className="pointer-events-none absolute -bottom-48 -right-32 h-[640px] w-[640px] rounded-full border border-[#C5A16D]/10" />

        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#B18B55]/[0.07] blur-[130px]" />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between">

          <Link to="/" className="group inline-flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center border border-[#C5A16D]/40 bg-[#211F1B] text-[#D7B77F] transition-colors group-hover:border-[#D8B982]">
              <Sparkles size={19} strokeWidth={1.3} />
            </span>

            <div>
              <span className="block font-serif text-2xl tracking-[0.04em] text-[#E8D5B2]">
                Fay'sParfique
              </span>

              <span className="block text-[9px] font-medium uppercase tracking-[0.32em] text-[#A99A83]">
                Fragrance Atelier
              </span>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A99A83] transition-colors hover:text-[#E8D5B2]"
          >
            <ArrowLeft size={13} />
            <span>Storefront</span>
          </Link>
        </div>

        {/* Editorial Copy */}
        <div className="relative z-10 my-auto max-w-lg py-12">

          <div className="mb-4 flex items-center gap-2.5">
            <span className="h-px w-7 bg-[#C5A16D]" />

            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#C5A16D]">
              Command & Curate
            </span>
          </div>

          <h2 className="font-serif text-4xl font-normal leading-[1.12] tracking-[-0.015em] text-[#F8F6F1] xl:text-5xl">
            Every bottle carries a story—curate it with{' '}
            <span className="italic text-[#E8D5B2]">
              precision.
            </span>
          </h2>

          <p className="mt-5 max-w-md text-[13.5px] leading-7 text-[#9C9284]">
            Manage your fragrance catalogue, track customer orders,
            monitor revenue trends, and keep stock levels accurate
            from one workspace.
          </p>

          <div className="mt-9 grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-7">

            <div>
              <p className="font-serif text-2xl font-normal text-[#E8D5B2]">
                50+
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#8E8476]">
                Signature Scents
              </p>
            </div>

            <div>
              <p className="font-serif text-2xl font-normal text-[#E8D5B2]">
                Swift
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#8E8476]">
                Order Dispatch
              </p>
            </div>

            <div>
              <p className="font-serif text-2xl font-normal text-[#E8D5B2]">
                24/7
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#8E8476]">
                Store Control
              </p>
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/[0.07] pt-6 text-[10px] uppercase tracking-[0.18em] text-[#756D61]">
          <span>© {new Date().getFullYear()} Fay'sParfique</span>
          <span>Authorised Staff Only</span>
        </div>
      </aside>

      {/* RIGHT LOGIN PANEL */}

      <main className="flex min-h-dvh w-full flex-col justify-between bg-[#1C1A16] px-5 py-7 sm:px-8 sm:py-10 lg:col-span-6 lg:px-12 xl:col-span-5 xl:px-14">

        {/* Mobile Header */}
        <div className="flex items-center justify-between lg:hidden">

          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center border border-[#C5A16D]/40 bg-[#25221D] text-[#D7B77F]">
              <Sparkles size={16} strokeWidth={1.3} />
            </span>

            <span className="font-serif text-xl tracking-[0.04em] text-[#E8D5B2]">
              Fay'sParfique
            </span>
          </Link>

          <Link
            to="/"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A99A83] transition-colors hover:text-[#E8D5B2]"
          >
            <ArrowLeft size={12} />
            <span>Store</span>
          </Link>
        </div>

        {/* Login Form */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="my-auto w-full py-8 lg:py-0"
        >
          <div className="mx-auto w-full max-w-[400px]">

            <div className="mb-7 sm:mb-8">

              <div className="mb-3 flex items-center gap-2 text-[#C5A16D]">
                <ShieldCheck size={16} />

                <span className="text-[9.5px] font-semibold uppercase tracking-[0.22em]">
                  Administration Portal
                </span>
              </div>

              <h1 className="font-serif text-3xl font-normal leading-tight text-[#F8F6F1] sm:text-[34px]">
                Welcome back
                <span className="italic text-[#C5A16D]">.</span>
              </h1>

              <p className="mt-2 text-[12.5px] leading-relaxed text-[#9C9284]">
                Sign in with your admin email or username to access
                the store dashboard.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">

              {/* Email or Username */}
              <div>
                <label
                  htmlFor="admin-identifier"
                  className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C7BDAE]"
                >
                  Email or Username
                </label>

                <div className="relative">
                  <User
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A8567]"
                  />

                  <input
                    id="admin-identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="admin@faysparfique.com or faysadmin"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck="false"
                    className="h-12 w-full rounded-xs border border-white/12 bg-[#141210] pl-11 pr-4 text-base text-[#F8F6F1] outline-none transition-colors placeholder:text-[#665F54] focus:border-[#C5A16D] sm:text-[13px]"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C7BDAE]"
                >
                  Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A8567]"
                  />

                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="h-12 w-full rounded-xs border border-white/12 bg-[#141210] pl-11 pr-12 text-base text-[#F8F6F1] outline-none transition-colors placeholder:text-[#665F54] focus:border-[#C5A16D] sm:text-[13px]"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    onMouseDown={(e) => e.preventDefault()}
                    className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xs text-[#938A7D] transition-colors hover:text-[#E8D5B2]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                onMouseEnter={() => setIsSubmitHovered(true)}
                onMouseLeave={() => setIsSubmitHovered(false)}
                onFocus={() => setIsSubmitHovered(true)}
                onBlur={() => setIsSubmitHovered(false)}
                style={{
                  backgroundColor: isSubmitHovered ? '#D8B982' : '#C5A16D',
                  color: '#171512',
                }}
                className="group mt-2 flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xs text-[10.5px] font-bold uppercase tracking-[0.18em] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#171512]/30 border-t-[#171512]" />
                    <span>Signing In</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>

                    <ArrowRight
                      size={15}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 border-t border-white/[0.08] pt-5">
              <p className="text-[11px] leading-relaxed text-[#7E7568]">
                Restricted access for authorised Fay'sParfique store
                administrators. Need help? Return to the storefront
                or contact your system administrator.
              </p>
            </div>

          </div>
        </motion.div>

        {/* Mobile Footer */}
        <p className="pt-4 text-center text-[9px] uppercase tracking-[0.16em] text-[#665F54] lg:hidden">
          © {new Date().getFullYear()} Fay'sParfique. All rights reserved.
        </p>
      </main>
    </div>
  )
}

export default AdminLogin
