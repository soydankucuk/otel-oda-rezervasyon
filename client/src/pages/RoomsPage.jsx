// Ana ekran: odalarin listesi + arama/filtre. Filtreler adres cubugundaki sorgudan okunur.
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import usePageTitle from '../hooks/usePageTitle'
import RoomCard from '../components/RoomCard'
import RoomFilters from '../components/RoomFilters'
import Pagination from '../components/Pagination'
import { FILTER_KEYS } from '../utils/filters'

const PAGE_SIZE = 9

export default function RoomsPage() {
  const [params, setParams] = useSearchParams()
  usePageTitle('Odalar')
  const [rooms, setRooms] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    const query = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k)]))
    api('/rooms', { query: { ...query, page: params.get('page'), limit: PAGE_SIZE } })
      .then((res) => {
        if (cancelled) return
        setRooms(res.data)
        setPagination(res.pagination)
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [params])

  // Bos alanlar adrese yazilmaz; filtre degisince 1. sayfaya donulur
  const applyFilters = (values) => {
    const next = new URLSearchParams()
    for (const k of FILTER_KEYS) if (values[k]) next.set(k, values[k])
    setParams(next)
  }

  const goToPage = (p) => {
    const next = new URLSearchParams(params)
    if (p > 1) next.set('page', p)
    else next.delete('page')
    setParams(next)
    window.scrollTo({ top: 0 })
  }

  // Tarih ve kisi secildiyse detay sayfasindaki rezervasyon formu dolu gelsin
  const carry = new URLSearchParams()
  for (const k of ['check_in', 'check_out', 'guests']) if (params.get(k)) carry.set(k, params.get(k))
  const carrySearch = carry.toString() ? `?${carry}` : ''

  return (
    <section className="container page stack-lg">
      <div className="stack">
        <h1>Konaklamanız için doğru odayı bulun</h1>
        <p className="muted">Tarih ve kişi sayısına göre boş odaları görün, fiyatları karşılaştırın, birkaç adımda ayırtın.</p>
      </div>

      <RoomFilters key={FILTER_KEYS.map((k) => params.get(k)).join('|')} params={params} onApply={applyFilters} />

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
          {pagination && <p className="mono muted result-count">{pagination.total} oda{params.get('check_in') ? ' seçtiğiniz tarihlerde boş' : ''}</p>}
          <ul className="room-grid">
            {rooms.map((room) => (
              <li key={room.id}><RoomCard room={room} search={carrySearch} /></li>
            ))}
          </ul>
          <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages} onChange={goToPage} />
        </>
      )}
    </section>
  )
}
