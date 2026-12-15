// Oda yonetimi listesi: arama + sayfalama, duzenleme sayfasina gecis, onayli silme.
// Rezervasyonu olan oda silinemez (sunucu 409 doner); bunun yerine "bakimda" yapilabilir.
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { api } from '../../api/client'
import Pagination from '../../components/Pagination'
import { formatPrice, unescapeText } from '../../utils/format'

export default function RoomsAdmin() {
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const page = Number(params.get('page')) || 1

  const [rooms, setRooms] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState(location.state?.flash ? { type: 'success', text: location.state.flash } : { type: '', text: '' })
  const [search, setSearch] = useState(q)
  const [deletingId, setDeletingId] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    return api('/rooms', { query: { q, page, limit: 10 } })
      .then((res) => { setRooms(res.data); setPagination(res.pagination) })
      .catch((err) => setMessage({ type: 'error', text: err.message }))
      .finally(() => setLoading(false))
  }, [q, page])

  useEffect(() => { load() }, [load])

  const submitSearch = (e) => {
    e.preventDefault()
    setParams(search.trim() ? { q: search.trim() } : {})
  }

  const goToPage = (p) => {
    const next = new URLSearchParams(params)
    if (p > 1) next.set('page', p)
    else next.delete('page')
    setParams(next)
  }

  const remove = async (room) => {
    try {
      await api(`/rooms/${room.id}`, { method: 'DELETE' })
      setMessage({ type: 'success', text: `Oda ${room.room_number} silindi.` })
      setDeletingId(null)
      await load()
    } catch (err) {
      setDeletingId(null)
      setMessage({
        type: 'error',
        text: err.status === 409 ? `Oda ${room.room_number} rezervasyon kaydı olduğu için silinemez. Kapatmak için düzenleyip "Bakımda" yapın.` : err.message,
      })
    }
  }

  return (
    <div className="stack-lg">
      <div className="row admin-head">
        <h2>Odalar</h2>
        <Link to="/admin/odalar/yeni" className="btn btn-primary">Yeni oda</Link>
      </div>

      {message.text && <div className={`alert alert-${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</div>}

      <form className="row admin-search" onSubmit={submitSearch} role="search">
        <label htmlFor="a-q" className="visually-hidden">Oda ara</label>
        <input id="a-q" type="search" className="input" placeholder="Oda no veya açıklama" maxLength={50}
          value={search} onChange={(e) => setSearch(e.target.value)} />
        <button type="submit" className="btn btn-secondary btn-sm">Ara</button>
      </form>

      {loading ? <p className="muted">Yükleniyor…</p> : rooms.length === 0 ? (
        <p className="muted">Aramanıza uyan oda yok.</p>
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Oda</th><th>Kat</th><th>Tip</th><th>Gecelik</th><th>Durum</th><th><span className="visually-hidden">İşlemler</span></th></tr>
              </thead>
              <tbody>
                {rooms.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.room_number}</strong></td>
                    <td className="mono">{r.floor}</td>
                    <td>{unescapeText(r.roomType?.name)}</td>
                    <td className="mono">{formatPrice(r.roomType?.price_per_night)}</td>
                    <td>
                      {r.status === 'available'
                        ? <span className="chip chip-success">Açık</span>
                        : <span className="chip chip-warning">Bakımda</span>}
                    </td>
                    <td>
                      <div className="row table-actions">
                        {deletingId === r.id ? (
                          <>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(r)}>Evet, sil</button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeletingId(null)}>Vazgeç</button>
                          </>
                        ) : (
                          <>
                            <Link to={`/admin/odalar/${r.id}`} className="btn btn-secondary btn-sm">Düzenle</Link>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeletingId(r.id)}>Sil</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={pagination?.totalPages} onChange={goToPage} />
        </>
      )}
    </div>
  )
}
