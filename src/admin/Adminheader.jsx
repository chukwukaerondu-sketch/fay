import { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Bell,
  ChevronDown,
  ExternalLink,
  LogOut,
  Settings,
  User,
  Store,
  CheckCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAdminAuth } from '../context/AdminAuthContext'

const PAGE_TITLES = {
  '/admin': 'Dashboard',
  '/admin/analytics': 'Store Analytics',
  '/admin/orders': 'Orders',
  '/admin/products': 'Products',
  '/admin/categories': 'Categories',
  '/admin/customers': 'Customers',
  '/admin/settings': 'Settings',
}

const INITIAL_NOTIFICATIONS = [
  {
    id: 'welcome',
    title: 'Dashboard ready',
    description: 'Monitor orders, scent inventory, and swift delivery fulfillment.',
    time: 'Just now',
    unread: true,
  },
  {
    id: 'setup',
    title: 'Storefront check',
    description: 'Confirm featured scents and pricing before sharing promotions.',
    time: 'Today',
    unread: true,
  },
]

function AdminHeader({ onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()
  const headerRef = useRef(null)
  const prefersReducedMotion = useReducedMotion()
  const { logout } = useAdminAuth()

  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)

  const currentPage = PAGE_TITLES[location.pathname] || 'Administration'
  const unreadCount = notifications.filter((item) => item.unread).length

  useEffect(() => {
    setNotificationsOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!notificationsOpen && !profileOpen) return

    const handlePointerDown = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setNotificationsOpen(false)
        setProfileOpen(false)
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setNotificationsOpen(false)
        setProfileOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [notificationsOpen, profileOpen])

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })))
  }

  const handleLogoutClick = () => {
    setNotificationsOpen(false)
    setProfileOpen(false)

    logout()
    onLogout?.()

    toast.success('Signed out of administration.')
    navigate('/', { replace: true })
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 flex h-[74px] items-center justify-between gap-3 border-b border-[#26221C] bg-[#11100E]/95 px-4 font-sans text-[#E8D5B2] antialiased backdrop-blur-md sm:h-[76px] sm:px-6 lg:px-8"
    >
      {/* Page Title & Breadcrumb */}
      <div className="min-w-0 pl-11 sm:pl-12 lg:pl-0">
        <div className="flex items-center gap-1.5 text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#9A8C76] sm:text-[10px]">
          <span className="truncate">Fay'sParfique</span>
          <span aria-hidden="true">/</span>
          <span className="text-[#B18B50]">Admin</span>
        </div>

        <h1 className="mt-0.5 truncate font-serif text-[20px] font-normal leading-tight text-[#FCFBF8] sm:text-[24px]">
          {currentPage}
        </h1>
      </div>

      {/* Right Actions */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        {/* Storefront Link */}
        <Link
          to="/"
          className="hidden min-h-[38px] items-center gap-2 rounded-sm border border-[#2D2821] bg-[#171512] px-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D7C4A3] transition-colors hover:border-[#B18B50] hover:text-[#FCFBF8] md:inline-flex"
        >
          <Store size={13} strokeWidth={1.75} />
          <span>View Store</span>
          <ExternalLink size={12} strokeWidth={1.75} />
        </Link>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((prev) => !prev)
              setProfileOpen(false)
            }}
            aria-expanded={notificationsOpen}
            aria-haspopup="true"
            aria-label="Notifications"
            className={`relative flex h-10 w-10 items-center justify-center rounded-sm transition-colors ${
              notificationsOpen
                ? 'bg-[#1D1A16] text-[#E8D5B2]'
                : 'text-[#B6A992] hover:bg-[#171512] hover:text-[#FCFBF8]'
            }`}
          >
            <Bell size={18} strokeWidth={1.7} />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-2.5 top-2 h-2 w-2 rounded-full border border-[#11100E] bg-[#B18B50]"
              />
            )}
          </button>

          <AnimatePresence>
            {notificationsOpen && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
                transition={
                  prefersReducedMotion ? { duration: 0 } : { duration: 0.16 }
                }
                className="fixed inset-x-3 top-[80px] z-40 rounded-sm border border-[#2E2922] bg-[#171512] shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[336px]"
              >
                <div className="flex items-center justify-between border-b border-[#26221C] px-4 py-3.5">
                  <h2 className="font-serif text-base font-normal text-[#FCFBF8]">
                    Notifications
                  </h2>
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#B18B50]">
                    {unreadCount > 0 ? `${unreadCount} Unread` : 'All Caught Up'}
                  </span>
                </div>

                <div className="max-h-[280px] divide-y divide-[#221F1A] overflow-y-auto">
                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      className={`px-4 py-3.5 transition-colors ${
                        item.unread ? 'bg-[#1C1915]' : 'bg-[#171512]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            item.unread ? 'bg-[#B18B50]' : 'bg-[#463F35]'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-semibold text-[#FCFBF8]">
                            {item.title}
                          </p>
                          <p className="mt-1 text-[11.5px] leading-relaxed text-[#B6A992]">
                            {item.description}
                          </p>
                          <p className="mt-1.5 text-[10px] text-[#8E816C]">
                            {item.time}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[#26221C] bg-[#11100E] px-4 py-2.5">
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    disabled={unreadCount === 0}
                    className="inline-flex min-h-[32px] items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E8D5B2] transition-colors hover:text-[#B18B50] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <CheckCheck size={13} />
                    <span>Mark read</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    className="min-h-[32px] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9A8C76] transition-colors hover:text-[#FCFBF8]"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Vertical Divider */}
        <div
          aria-hidden="true"
          className="mx-0.5 h-7 w-px bg-[#26221C] sm:mx-1"
        />

        {/* Admin Profile Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev)
              setNotificationsOpen(false)
            }}
            aria-expanded={profileOpen}
            aria-haspopup="true"
            aria-label="Admin profile menu"
            className="flex min-h-[40px] items-center gap-2 rounded-sm px-1.5 py-1 transition-colors hover:bg-[#171512] sm:gap-2.5 sm:px-2"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C5A46D]/50 bg-[#171512] font-serif text-sm text-[#E8D5B2]">
              F
            </div>

            <div className="hidden text-left sm:block">
              <p className="text-[11.5px] font-semibold leading-none text-[#FCFBF8]">
                Store Admin
              </p>
              <p className="mt-1 text-[9.5px] leading-none text-[#9A8C76]">
                Administrator
              </p>
            </div>

            <ChevronDown
              size={14}
              className={`hidden text-[#9A8C76] transition-transform duration-200 sm:block ${
                profileOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
                transition={
                  prefersReducedMotion ? { duration: 0 } : { duration: 0.16 }
                }
                className="fixed inset-x-3 top-[80px] z-40 rounded-sm border border-[#2E2922] bg-[#171512] py-1.5 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-56"
              >
                <div className="border-b border-[#26221C] px-4 py-3">
                  <p className="text-[12px] font-semibold text-[#FCFBF8]">
                    Store Admin
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[#9A8C76]">
                    Fay'sParfique Operations
                  </p>
                </div>

                <div className="py-1">
                  <Link
                    to="/admin/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex min-h-[38px] items-center gap-3 px-4 py-2 text-[11.5px] text-[#D7C4A3] transition-colors hover:bg-[#221F1A] hover:text-[#FCFBF8]"
                  >
                    <Settings size={15} strokeWidth={1.7} />
                    <span>Settings</span>
                  </Link>

                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="flex min-h-[38px] items-center gap-3 px-4 py-2 text-[11.5px] text-[#D7C4A3] transition-colors hover:bg-[#221F1A] hover:text-[#FCFBF8]"
                  >
                    <User size={15} strokeWidth={1.7} />
                    <span>Visit Storefront</span>
                  </Link>
                </div>

                <div className="border-t border-[#26221C] pt-1">
                  <button
                    type="button"
                    onClick={handleLogoutClick}
                    className="flex min-h-[38px] w-full items-center gap-3 px-4 py-2 text-[11.5px] font-medium text-[#E08A70] transition-colors hover:bg-[#261916]"
                  >
                    <LogOut size={15} strokeWidth={1.7} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}

export default AdminHeader