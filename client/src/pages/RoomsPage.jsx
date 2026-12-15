// Ana ekran: odalarin listesi.
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import RoomCard from '../components/RoomCard'

export default function RoomsPage() {
  const [rooms, setRooms] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    api('/rooms', { query: { limit: 9 } })
      .then((res) => {
        if (cancelled) return
        setRooms(res.data)
        setPagination(res.pagination)
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [])

  return (
    <section className="container page stack-lg">
      <div className="stack">
        <h1>Konaklamanız için doğru odayı bulun</h1>
        <p className="muted">Tarih ve kişi sayısına göre boş odaları görün, fiyatları karşılaştırın, birkaç adımda ayırtın.</p>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {loading ? (
        <p className="muted" aria-live="polite">Odalar yükleniyor…</p>
      ) : rooms.length === 0 && !error ? (
        <div className="card stack empty">
          <h3>Uygun oda bulunamadı</h3>
          <p className="muted">Arama ölçütlerini değiştirerek tekrar deneyin.</p>
        </div>
      ) : (
        <>
          {pagination && <p className="mono muted result-count">{pagination.total} oda</p>}
          <ul className="room-grid">
            {rooms.map((room) => (
              <li key={room.id}><RoomCard room={room} /></li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
