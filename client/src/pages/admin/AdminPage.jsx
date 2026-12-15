// Yonetim paneli (yalnizca admin). Alt sayfalar: odalar ve oda tipleri.
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import RoomTypesAdmin from './RoomTypesAdmin'
import RoomsAdmin from './RoomsAdmin'
import RoomFormPage from './RoomFormPage'
import usePageTitle from '../../hooks/usePageTitle'

export default function AdminPage() {
  usePageTitle('Yönetim')
  return (
    <section className="container page stack-lg">
      <div className="stack">
        <span className="chip">Yönetim</span>
        <h1>Otel yönetimi</h1>
        <p className="muted">Odaları ve oda tiplerini ekleyin, düzenleyin. Fiyat ve kapasite oda tipinde tutulur.</p>
      </div>

      <nav className="tabs" aria-label="Yönetim bölümleri">
        <NavLink to="/admin/odalar" className="tab">Odalar</NavLink>
        <NavLink to="/admin/oda-tipleri" className="tab">Oda tipleri</NavLink>
      </nav>

      <Routes>
        <Route index element={<Navigate to="odalar" replace />} />
        <Route path="odalar" element={<RoomsAdmin />} />
        <Route path="odalar/yeni" element={<RoomFormPage />} />
        <Route path="odalar/:id" element={<RoomFormPage />} />
        <Route path="oda-tipleri" element={<RoomTypesAdmin />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </section>
  )
}
