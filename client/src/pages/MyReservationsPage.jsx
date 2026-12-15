// Rezervasyonlarim: misafir kendi rezervasyonlarini, admin hepsini gorur. Iptal iki adimli (once onay).
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import usePageTitle from '../hooks/usePageTitle'
import { useAuth } from '../context/AuthContext'
import Pagination from '../components/Pagination'
import { formatDate, formatPrice, isoDate, nightsBetween, unescapeText } from '../utils/format'

const STATUS_TABS = [
  ['', 'Tümü'],
  ['confirmed', 'Onaylı'],
  ['cancelled', 'İptal'],
]

function ReservationItem({ r, showGuest, onCancelled }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const room = r.room
  const cancellable = r.status === 'confirmed' && String(r.check_out) > isoDate()
  const nights = nightsBetween(r.check_in, r.check_out)

  const cancel = async () => {
    setBusy(true)
    setError('')
    try {
      await api(`/reservations/${r.id}/cancel`, { method: 'PATCH' })
      onCancelled()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <li className="card res-item">
      <div className="res-main">
        <div className="row">
          <span className="chip">#{r.id}</span>
          {r.status === 'confirmed'
            ? <span className="chip chip-success">Onaylı</span>
            : <span className="chip chip-danger">İptal edildi</span>}
        </div>
        <h3>
          <Link to={`/odalar/${room.id}`}>Oda {room.room_number}</Link>
          <span className="muted"> · {unescapeText(room.roomType?.name)}</span>
        </h3>
        <p className="mono res-dates">
          {formatDate(r.check_in)} → {formatDate(r.check_out)} · {nights} gece · {r.guest_count} kişi
        </p>
        {showGuest && r.user && <p className="muted res-guest">{unescapeText(r.user.full_name)} · {r.user.email}</p>}
        {error && <div className="alert alert-error" role="alert">{error}</div>}
      </div>
      <div className="res-side">
        <strong className="res-price">{formatPrice(r.total_price)}</strong>
        {cancellable && !confirming && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirming(true)}>İptal et</button>
        )}
        {confirming && (
          <div className="row res-confirm">
            <span className="muted">Emin misiniz?</span>
            <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={cancel}>
              {busy ? 'İptal ediliyor…' : 'Evet, iptal et'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setConfirming(false)}>Vazgeç</button>
          </div>
        )}
      </div>
    </li>
  )
}

export default function MyReservationsPage() {
  const { isAdmin } = useAuth()
  usePageTitle(isAdmin ? 'Tüm rezervasyonlar' : 'Rezervasyonlarım')
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || ''
  const page = Number(params.get('page')) || 1

  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState(location.state?.flash || '')

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    return api('/reservations', { query: { status, page, limit: 10 } })
      .then((res) => { setItems(res.data); setPagination(res.pagination) })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [status, page])

  useEffect(() => { load() }, [load])

  const setQuery = (next) => {
    const q = new URLSearchParams()
    if (next.status) q.set('status', next.status)
    if (next.page > 1) q.set('page', next.page)
    setParams(q)
  }

  return (
    <section className="container page stack-lg">
      <div className="stack">
        <h1>{isAdmin ? 'Tüm rezervasyonlar' : 'Rezervasyonlarım'}</h1>
        <p className="muted">
          {isAdmin ? 'Oteldeki tüm rezervasyonları görün ve gerekirse iptal edin.' : 'Yaklaşan ve geçmiş konaklamalarınız. Henüz başlamamış rezervasyonu iptal edebilirsiniz.'}
        </p>
      </div>

      {flash && (
        <div className="alert alert-success row" role="status">
          <span>{flash}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFlash('')}>Kapat</button>
        </div>
      )}

      <div className="tabs" role="group" aria-label="Duruma göre filtrele">
        {STATUS_TABS.map(([value, label]) => (
          <button key={value || 'all'} type="button" className={`tab${status === value ? ' is-active' : ''}`}
            aria-pressed={status === value} onClick={() => setQuery({ status: value, page: 1 })}>
            {label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {loading ? (
        <p className="muted" aria-live="polite">Rezervasyonlar yükleniyor…</p>
      ) : items.length === 0 && !error ? (
        <div className="card stack empty">
          <h3>Burada henüz rezervasyon yok</h3>
          <p className="muted">Odalara göz atıp ilk rezervasyonunuzu yapabilirsiniz.</p>
          <Link to="/" className="btn btn-primary">Odalara göz at</Link>
        </div>
      ) : (
        <>
          <ul className="res-list">
            {items.map((r) => (
              <ReservationItem key={r.id} r={r} showGuest={isAdmin}
                onCancelled={() => { setFlash(`#${r.id} numaralı rezervasyon iptal edildi.`); load() }} />
            ))}
          </ul>
          <Pagination page={page} totalPages={pagination?.totalPages} onChange={(p) => setQuery({ status, page: p })} />
        </>
      )}
    </section>
  )
}
