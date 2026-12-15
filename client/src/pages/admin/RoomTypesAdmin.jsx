// Oda tipleri yonetimi: liste + ekleme/duzenleme formu + silme.
// Bu tipte oda varsa sunucu silmeye izin vermez (409) ve mesaj gosterilir.
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api/client'
import { formatPrice, unescapeText } from '../../utils/format'

const EMPTY = { name: '', description: '', price_per_night: '', capacity: '' }

function validate(f) {
  const e = {}
  if (f.name.trim().length < 2 || f.name.trim().length > 50) e.name = 'Ad 2-50 karakter olmalı'
  if (f.price_per_night === '' || Number(f.price_per_night) < 0) e.price_per_night = 'Gecelik fiyat 0 veya daha büyük olmalı'
  const c = Number(f.capacity)
  if (!Number.isInteger(c) || c < 1 || c > 20) e.capacity = 'Kapasite 1-20 arası olmalı'
  if (f.description.length > 1000) e.description = 'Açıklama en fazla 1000 karakter'
  return e
}

export default function RoomTypesAdmin() {
  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null) // null: form kapali, 'new' ya da tip id'si
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const load = useCallback(() => {
    return api('/room-types')
      .then(setTypes)
      .catch((err) => setMessage({ type: 'error', text: err.message }))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const openForm = (type) => {
    setErrors({})
    setMessage({ type: '', text: '' })
    if (type) {
      setEditing(type.id)
      setForm({
        name: unescapeText(type.name),
        description: unescapeText(type.description),
        price_per_night: String(Number(type.price_per_night)),
        capacity: String(type.capacity),
      })
    } else {
      setEditing('new')
      setForm(EMPTY)
    }
  }

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    const body = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price_per_night: Number(form.price_per_night),
      capacity: Number(form.capacity),
    }
    try {
      if (editing === 'new') await api('/room-types', { method: 'POST', body })
      else await api(`/room-types/${editing}`, { method: 'PUT', body })
      setMessage({ type: 'success', text: editing === 'new' ? 'Oda tipi eklendi.' : 'Oda tipi güncellendi.' })
      setEditing(null)
      await load()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
      setErrors(err.fieldErrors ? err.fieldErrors() : {})
    } finally {
      setSaving(false)
    }
  }

  const remove = async (type) => {
    setMessage({ type: '', text: '' })
    try {
      await api(`/room-types/${type.id}`, { method: 'DELETE' })
      setMessage({ type: 'success', text: `"${unescapeText(type.name)}" silindi.` })
      setDeletingId(null)
      await load()
    } catch (err) {
      setDeletingId(null)
      setMessage({
        type: 'error',
        text: err.status === 409 ? 'Bu tipte oda olduğu için silinemez. Önce odaları başka tipe taşıyın veya silin.' : err.message,
      })
    }
  }

  return (
    <div className="stack-lg">
      <div className="row admin-head">
        <h2>Oda tipleri</h2>
        {editing === null && <button type="button" className="btn btn-primary" onClick={() => openForm(null)}>Yeni oda tipi</button>}
      </div>

      {message.text && <div className={`alert alert-${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</div>}

      {editing !== null && (
        <form className="card stack admin-form" onSubmit={save} noValidate>
          <h3>{editing === 'new' ? 'Yeni oda tipi' : 'Oda tipini düzenle'}</h3>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="t-name">Ad</label>
              <input id="t-name" name="name" className="input" value={form.name} onChange={update} aria-invalid={Boolean(errors.name)} />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="t-price">Gecelik fiyat (₺)</label>
              <input id="t-price" name="price_per_night" type="number" min="0" step="50" className="input"
                value={form.price_per_night} onChange={update} aria-invalid={Boolean(errors.price_per_night)} />
              {errors.price_per_night && <span className="field-error">{errors.price_per_night}</span>}
            </div>
            <div className="field">
              <label htmlFor="t-cap">Kapasite (kişi)</label>
              <input id="t-cap" name="capacity" type="number" min="1" max="20" className="input"
                value={form.capacity} onChange={update} aria-invalid={Boolean(errors.capacity)} />
              {errors.capacity && <span className="field-error">{errors.capacity}</span>}
            </div>
            <div className="field form-wide">
              <label htmlFor="t-desc">Açıklama</label>
              <textarea id="t-desc" name="description" className="input" maxLength={1000}
                value={form.description} onChange={update} aria-invalid={Boolean(errors.description)} />
              {errors.description && <span className="field-error">{errors.description}</span>}
            </div>
          </div>
          <div className="row">
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Vazgeç</button>
          </div>
        </form>
      )}

      {loading ? <p className="muted">Yükleniyor…</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Ad</th><th>Açıklama</th><th>Kapasite</th><th>Gecelik</th><th><span className="visually-hidden">İşlemler</span></th></tr>
            </thead>
            <tbody>
              {types.map((t) => (
                <tr key={t.id}>
                  <td><strong>{unescapeText(t.name)}</strong></td>
                  <td className="muted">{unescapeText(t.description) || '—'}</td>
                  <td className="mono">{t.capacity} kişi</td>
                  <td className="mono">{formatPrice(t.price_per_night)}</td>
                  <td>
                    <div className="row table-actions">
                      {deletingId === t.id ? (
                        <>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(t)}>Evet, sil</button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeletingId(null)}>Vazgeç</button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openForm(t)}>Düzenle</button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeletingId(t.id)}>Sil</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
