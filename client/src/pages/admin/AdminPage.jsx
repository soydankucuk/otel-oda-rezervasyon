// Yonetim paneli (yalnizca admin). Alt sayfalar: odalar ve oda tipleri.
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import RoomTypesAdmin from './RoomTypesAdmin'

export default function AdminPage() {
  return (
    <section className="container page stack-lg">
      <div className="stack">
        <span className="chip">Yönetim</span>
        <h1>Otel yönetimi</h1>
        <p className="muted">Odaları ve oda tiplerini ekleyin, düzenleyin. Fiyat ve kapasite oda tipinde tutulur.</p>
      </div>

      <nav className="tabs" aria-label="Yönetim bölümleri">
        <NavLink to="/admin/oda-tipleri" className="tab">Oda tipleri</NavLink>
      </nav>

      <Routes>
        <Route index element={<Navigate to="oda-tipleri" replace />} />
        <Route path="oda-tipleri" element={<RoomTypesAdmin />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </section>
  )
}
