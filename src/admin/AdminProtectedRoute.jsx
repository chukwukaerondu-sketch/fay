import { Navigate, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../context/AdminAuthContext'

function AdminProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAdminAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#171512] px-4 text-[#E8D5B2]">
        <span className="h-7 w-7 animate-spin rounded-full border-2 border-[#C5A16D]/25 border-t-[#C5A16D]" />
        <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A99A83]">
          Verifying Session
        </p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />
  }

  return children
}

export default AdminProtectedRoute