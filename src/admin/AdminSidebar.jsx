import { useState, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  LayoutDashboard,
  ShoppingBag,
   BarChart3,
  Package,
  Tags,
  Users,
  Settings,
  ChevronLeft,
  Menu,
  X,
  LogOut,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAdminAuth } from '../context/AdminAuthContext'

const NAVIGATION_SECTIONS = [
  {
  title: 'OVERVIEW',
  items: [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard, end: true },
    { name: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
  ],
},
  {
    title: 'STORE MANAGEMENT',
    items: [
      { name: 'Orders', path: '/admin/orders', icon: ShoppingBag },
      { name: 'Products', path: '/admin/products', icon: Package },
      { name: 'Categories', path: '/admin/categories', icon: Tags },
      { name: 'Customers', path: '/admin/customers', icon: Users },
    ],
  },
  {
    title: 'PREFERENCES',
    items: [
      { name: 'Settings', path: '/admin/settings', icon: Settings },
    ],
  },
]

const MENU_SCROLL_CLASSES =
  'min-h-0 flex-1 space-y-7 overflow-y-auto py-6 pr-2 [scrollbar-width:thin] [scrollbar-color:rgba(215,185,135,0.4)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#D7B987]/40 hover:[&::-webkit-scrollbar-thumb]:bg-[#D7B987]/65'

function SidebarBody({
  collapsed = false,
  onToggleCollapse,
  onCloseMobile,
  onLogoutClick,
  prefersReducedMotion,
}) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {/* Fixed Brand Header */}
      <div
        className={`flex h-[84px] shrink-0 items-center border-b border-white/10 ${
          collapsed ? 'justify-center px-3' : 'justify-between px-6'
        }`}
      >
        {collapsed ? (
          <NavLink
            to="/admin"
            title="Fay'sParfique Admin"
            className="flex h-10 w-10 items-center justify-center rounded-sm border border-[#C5A574]/35 bg-[#C5A574]/10 font-serif text-xl text-[#E5C99B] transition-colors hover:border-[#E5C99B]"
          >
            F
          </NavLink>
        ) : (
          <div className="min-w-0">
            <h2 className="truncate font-serif text-[23px] tracking-wide text-[#E5C99B]">
              Fay's<span className="text-[#B18B50]">Parfique</span>
            </h2>
            <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.25em] text-white/40">
              Store Administration
            </p>
          </div>
        )}

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-9 w-9 items-center justify-center rounded-sm text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        )}
      </div>

      {/* Scrollable Menu List with Visible Scrollbar */}
      <nav
        aria-label="Admin navigation"
        className={`${MENU_SCROLL_CLASSES} ${collapsed ? 'pl-2.5' : 'pl-4'}`}
      >
        {NAVIGATION_SECTIONS.map((section) => (
          <div key={section.title}>
            {!collapsed ? (
              <p className="mb-2.5 px-3 text-[9px] font-semibold tracking-[0.22em] text-white/35">
                {section.title}
              </p>
            ) : (
              <div className="mx-auto mb-2.5 h-px w-6 bg-white/10" />
            )}

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    title={collapsed ? item.name : undefined}
                    onClick={() => onCloseMobile?.()}
                    className={({ isActive }) =>
                      `group relative flex items-center rounded-sm py-2.5 text-[12px] font-medium transition-all duration-200 ${
                        collapsed ? 'justify-center px-2' : 'gap-3 px-3'
                      } ${
                        isActive
                          ? 'bg-[#C5A574]/15 text-[#E5C99B]'
                          : 'text-white/55 hover:bg-white/[0.05] hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="admin-active-indicator"
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 420, damping: 32 }
                            }
                            className="absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-r bg-[#D7B987]"
                          />
                        )}

                        <Icon
                          size={17}
                          strokeWidth={1.7}
                          className={`shrink-0 transition-colors ${
                            isActive
                              ? 'text-[#D7B987]'
                              : 'text-white/45 group-hover:text-white'
                          }`}
                        />

                        {!collapsed && <span className="truncate">{item.name}</span>}
                      </>
                    )}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Fixed Bottom Admin Profile & Collapse */}
      <div
        className={`shrink-0 border-t border-white/10 ${
          collapsed ? 'p-2.5' : 'p-4'
        }`}
      >
        <div
          className={`flex items-center rounded-sm bg-white/[0.04] ${
            collapsed ? 'justify-center p-2' : 'justify-between gap-2.5 p-2.5'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#C5A574]/30 bg-[#C5A574]/15 font-serif text-xs text-[#E5C99B]">
              F
            </div>

            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-medium text-white">
                  Store Admin
                </p>
                <p className="truncate text-[9.5px] text-white/40">
                  Administrator
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              type="button"
              onClick={onLogoutClick}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-[#E08A70]/80 transition-colors hover:bg-[#261916] hover:text-[#E08A70]"
            >
              <LogOut size={14} />
            </button>
          )}
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="mt-2.5 hidden h-10 w-full items-center justify-center gap-2 rounded-sm border border-white/10 text-[10px] font-medium uppercase tracking-[0.16em] text-white/45 transition-colors hover:border-white/20 hover:bg-white/[0.04] hover:text-white lg:flex"
          >
            <ChevronLeft
              size={15}
              className={`transition-transform duration-200 ${
                collapsed ? 'rotate-180' : ''
              }`}
            />
            {!collapsed && <span>Collapse</span>}
          </button>
        )}
      </div>
    </div>
  )
}

function AdminSidebar({ onLogout }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const prefersReducedMotion = useReducedMotion()
  const navigate = useNavigate()
  const { logout } = useAdminAuth()

  useEffect(() => {
    if (!mobileOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen])

  const handleLogoutClick = () => {
    setMobileOpen(false)
    logout()
    onLogout?.()
    toast.success('Signed out of administration.')
    navigate('/', { replace: true })
  }

  return (
    <>
      {/* Mobile navigation trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-4 z-40 flex h-10 w-10 items-center justify-center rounded-sm border border-[#E8E1D5] bg-[#FCFBF8] text-[#171512] shadow-sm transition-colors hover:border-[#B18B50] lg:hidden"
        aria-label="Open navigation"
      >
        <Menu size={18} />
      </button>

      {/* Static desktop sidebar with scrollable menu only */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-white/10 bg-[#171512] text-[#F8F6F1] transition-[width] duration-300 lg:flex ${
          collapsed ? 'w-[78px]' : 'w-[268px]'
        }`}
      >
        <SidebarBody
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          onLogoutClick={handleLogoutClick}
          prefersReducedMotion={prefersReducedMotion}
        />
      </aside>

      {/* Mobile drawer with scrollable menu only */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[1px] lg:hidden"
              aria-label="Close navigation overlay"
            />

            <motion.aside
              initial={prefersReducedMotion ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '-100%' }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', damping: 28, stiffness: 260 }
              }
              className="fixed inset-y-0 left-0 z-50 flex h-screen w-[280px] flex-col bg-[#171512] text-[#F8F6F1] shadow-2xl lg:hidden"
            >
              <SidebarBody
                collapsed={false}
                onCloseMobile={() => setMobileOpen(false)}
                onLogoutClick={handleLogoutClick}
                prefersReducedMotion={prefersReducedMotion}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

export default AdminSidebar