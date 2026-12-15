// Giris gerektiren sayfalari korur. Giris yoksa /giris'e yollar (sonra geri donulsun diye adresi hatirlar).
// role="admin" verilirse yalnizca admin girebilir; misafir ana sayfaya doner.
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <p className="muted container page">Yükleniyor…</p>
  if (!user) return <Navigate to="/giris" replace state={{ from: location.pathname + location.search }} />
  if (role && user.role !== role) return <Navigate to="/" replace />
  return children
}
