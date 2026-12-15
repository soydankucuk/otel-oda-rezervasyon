// Oda detayi: oda ve tip bilgileri; sag tarafta rezervasyon alani.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import usePageTitle from '../hooks/usePageTitle'
import { formatPrice, unescapeText } from '../utils/format'
import NotFoundPage from './NotFoundPage'
import ReservationForm from '../components/ReservationForm'

export default function RoomDetailPage() {
  const { id } = useParams()
  const [room, setRoom] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | notfound | error
  const [error, setError] = useState('')
  usePageTitle(room ? `Oda ${room.room_number}` : 'Oda')

  useEffect(() => {
    let cancelled = false
    api(`/rooms/${id}`)
      .then((r) => { if (!cancelled) { setRoom(r); setStatus('ready') } })
      .catch((err) => {
        if (cancelled) return
        setStatus(err.status === 404 || err.status === 400 ? 'notfound' : 'error')
        setError(err.message)
      })
    return () => { cancelled = true }
  }, [id])

  if (status === 'notfound') return <NotFoundPage />
  if (status === 'loading') return <p className="container page muted" aria-live="polite">Oda yükleniyor…</p>
  if (status === 'error') return <div className="container page"><div className="alert alert-error" role="alert">{error}</div></div>

  const type = room.roomType
  const facts = [
    ['Oda no', room.room_number],
    ['Kat', `${room.floor}. kat`],
    ['Kapasite', `${type.capacity} kişi`],
    ['Gecelik', formatPrice(type.price_per_night)],
  ]

  return (
    <section className="container page stack-lg">
      <Link to="/" className="back-link mono">← Tüm odalar</Link>

      <div className="detail-grid">
        <div className="stack-lg">
          <div className="stack">
            <div className="row">
              <span className="chip">Oda {room.room_number}</span>
              {room.status === 'maintenance'
                ? <span className="chip chip-warning">Bakımda</span>
                : <span className="chip chip-success">Rezervasyona açık</span>}
            </div>
            <h1>{unescapeText(type.name)} oda</h1>
            <p className="muted lead">{unescapeText(room.description || type.description)}</p>
          </div>

          <dl className="facts">
            {facts.map(([k, v]) => (
              <div key={k} className="fact">
                <dt className="mono muted">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          {room.description && type.description && (
            <div className="stack">
              <h2>{unescapeText(type.name)} tipi hakkında</h2>
              <p className="muted">{unescapeText(type.description)}</p>
            </div>
          )}
        </div>

        <aside className="card stack booking-card" aria-label="Rezervasyon">
          <h2>{formatPrice(type.price_per_night)} <span className="muted per-night">/ gece</span></h2>
          <ReservationForm room={room} />
        </aside>
      </div>
    </section>
  )
}
