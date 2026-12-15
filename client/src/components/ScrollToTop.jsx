import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Yeni sayfaya gecince en uste kaydir (ayni sayfada yalnizca filtre degisirse kaydirma)
export default function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}
