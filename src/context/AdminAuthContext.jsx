
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react'

const AdminAuthContext = createContext(null)

const API_URL =
  'https://fayapi.easycoinsinvest.com/wp-json/fay-admin/v1'

const SESSION_KEY = 'fay_admin_session'

async function apiRequest(endpoint, options = {}, token = null) {
  let response

  try {
    const headers = {
      ...(options.body
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
      ...options.headers,
    }

    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    })
  } catch (error) {
    console.error('API connection error:', error)

    throw new Error(
      'Unable to connect to the server. Check your internet connection or API CORS settings.'
    )
  }

  const result = await response.json().catch(() => ({
    message: 'Invalid server response.',
  }))

  if (!response.ok || result?.success === false) {
    console.error('API response error:', {
      endpoint,
      status: response.status,
      response: result,
    })

    throw new Error(
      result?.message ||
      result?.data?.message ||
      'Request failed. Please try again.'
    )
  }

  return result
}

async function validateAdminToken(token) {
  const result = await apiRequest(
    '/me',
    { method: 'GET' },
    token
  )

  const admin = result?.data?.admin

  if (!admin || admin.role !== 'administrator') {
    throw new Error(
      'Unable to verify your administrator account.'
    )
  }

  return {
    token,
    id: admin.id,
    email: admin.email,
    username: admin.username,
    name: admin.name || admin.username,
    role: admin.role,
  }
}

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    const restoreSession = async () => {
      const savedSession = sessionStorage.getItem(SESSION_KEY)

      if (!savedSession) {
        if (active) setLoading(false)
        return
      }

      try {
        const session = JSON.parse(savedSession)

        if (!session?.token) {
          throw new Error('Invalid session.')
        }

        const verifiedAdmin = await validateAdminToken(
          session.token
        )

        if (!active) return

        sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify(verifiedAdmin)
        )

        setAdmin(verifiedAdmin)
      } catch (error) {
        console.error(
          'Session restoration failed:',
          error.message
        )

        sessionStorage.removeItem(SESSION_KEY)

        if (active) setAdmin(null)
      } finally {
        if (active) setLoading(false)
      }
    }

    restoreSession()

    return () => {
      active = false
    }
  }, [])

  const login = async (identifier, password) => {
    const normalizedIdentifier = String(
      identifier || ''
    ).trim()

    if (!normalizedIdentifier || !password) {
      throw new Error('Please enter your login details.')
    }

    const result = await apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify({
        login: normalizedIdentifier,
        password,
      }),
    })

    const token = result?.data?.token

    if (!token) {
      throw new Error(
        'WordPress did not return an authentication token.'
      )
    }

    const verifiedAdmin = await validateAdminToken(token)

    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify(verifiedAdmin)
    )

    setAdmin(verifiedAdmin)

    return verifiedAdmin
  }

  const logout = useCallback(async () => {
    const token = admin?.token

    try {
      if (token) {
        await apiRequest(
          '/logout',
          { method: 'POST' },
          token
        )
      }
    } catch (error) {
      console.error(
        'Server logout failed:',
        error.message
      )
    } finally {
      sessionStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem('fay_admin_authenticated')
      sessionStorage.removeItem('fay_admin_user')

      localStorage.removeItem(SESSION_KEY)
      localStorage.removeItem('fay_admin_authenticated')
      localStorage.removeItem('fay_admin_user')

      setAdmin(null)
    }
  }, [admin?.token])

  // Reusable authenticated request for admin pages.
  const authenticatedRequest = useCallback(
    async (endpoint, options = {}) => {
      if (!admin?.token) {
        throw new Error(
          'Your admin session has expired. Please log in again.'
        )
      }

      return apiRequest(
        endpoint,
        options,
        admin.token
      )
    },
    [admin?.token]
  )

  // Useful when a component needs to build its own fetch request.
  const getAuthHeaders = useCallback(() => {
    if (!admin?.token) {
      throw new Error(
        'Your admin session has expired. Please log in again.'
      )
    }

    return {
      Authorization: `Bearer ${admin.token}`,
    }
  }, [admin?.token])

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        token: admin?.token || '',
        loading,
        isAuthenticated: Boolean(admin),
        login,
        logout,
        authenticatedRequest,
        getAuthHeaders,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  )
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext)

  if (!context) {
    throw new Error(
      'useAdminAuth must be used within AdminAuthProvider'
    )
  }

  return context
}
