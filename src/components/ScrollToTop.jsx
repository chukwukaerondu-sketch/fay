import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function ScrollToTop({ behavior = 'instant' }) {
  const { pathname, search, hash } = useLocation()

  useEffect(() => {
    // If navigating to an in-page anchor (#section), let the browser scroll to it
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