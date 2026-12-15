// Oda ekleme / duzenleme ekrani. Adres /admin/odalar/yeni ise ekleme, /admin/odalar/:id ise duzenleme.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api/client'
import { formatPrice, unescapeText } from '../../utils/format'

const EMPTY = { room_number: '', floor: '', room_type_id: '', status: 'available', description: '' }

function validate(f) {
  const e = {}
  if (!/^[A-Za-z0-9-]{1,10}$/.test(f.room_number.trim())) e.room_number = 'Oda numarası 1-10 karakter (harf, rakam, -)'
  const floor = Number(f.floor)
  if (f.floor === '' || !Number.isInteger(floor) || floor < -5 || floor > 200) e.floor = 'Kat -5 ile 200 arasında tam sayı olmalı'
  if (!f.room_type_id) e.room_type_id = 'Oda tipi seçin'
  if (f.description.length > 1000) e.description = 'Açıklama en fazla 1000 karakter'
  return e
}

export default function RoomFormPage() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()

  const [form, setForm] = useState(EMPTY)
  const [types, setTypes] = useState([])
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    const requests = [api('/room-types'), isNew ? Promise.resolve(null) : api(`/rooms/${id}`)]
    Promise.all(requests)
      .then(([t, room]) => {
        if (cancelled) return
        setTypes(t)
        if (room) {
          setForm({
            room_number: room.room_number,
            floor: String(room.floor),
            room_type_id: String(room.room_type_id),
            status: room.status,
            description: unescapeText(room.description),
          })
        }
      })
      .catch((err) => !cancelled && setError(err.status === 404 ? 'Oda bulunamadı.' : err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [id, isNew])

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setError('')
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    const body = {
      room_number: form.room_number.trim(),
      floor: Number(form.floor),
      room_type_id: Number(form.room_type_id),
      status: form.status,
      description: form.description.trim() || null,
    }
    try {
      if (isNew) await api('/rooms', { method: 'POST', body })
      else await api(`/rooms/${id}`, { method: 'PUT', body })
      navigate('/admin/odalar', { state: { flash: `Oda ${body.room_number} ${isNew ? 'eklendi' : 'güncellendi'}.` } })
    } catch (err) {
      // 409: ayni oda numarasi zaten var
      setError(err.status === 409 ? `${body.room_number} numaralı oda zaten var.` : err.message)
      if (err.fieldErrors) setErrors(err.fieldErrors())
      setSaving(false)
    }
  }

  if (loading) return <p className="muted">Yükleniyor…</p>

  return (
    <form className="card stack admin-form" onSubmit={save} noValidate>
      <Link to="/admin/odalar" className="back-link mono">← Odalar</Link>
      <h2>{isNew ? 'Yeni oda ekle' : `Oda ${form.room_number} düzenle`}</h2>
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <div className="form-grid">
        <div className="field">
          <label htmlFor="o-no">Oda numarası</label>
          <input id="o-no" name="room_number" className="input" maxLength={10} placeholder="ör. 305"
            value={form.room_number} onChange={update} aria-invalid={Boolean(errors.room_number)} />
          {errors.room_number && <span className="field-error">{errors.room_number}</span>}
        </div>
        <div className="field">
          <label htmlFor="o-floor">Kat</label>
          <input id="o-floor" name="floor" type="number" min="-5" max="200" className="input"
            value={form.floor} onChange={update} aria-invalid={Boolean(errors.floor)} />
          {errors.floor && <span className="field-error">{errors.floor}</span>}
        </div>
        <div className="field">
          <label htmlFor="o-type">Oda tipi</label>
          <select id="o-type" name="room_type_id" className="input" value={form.room_type_id} onChange={update}
            aria-invalid={Boolean(errors.room_type_id)}>
            <option value="">Seçin</option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {unescapeText(t.name)} · {t.capacity} kişi · {formatPrice(t.price_per_night)}
              </option>
            ))}
          </select>
          {errors.room_type_id && <span className="field-error">{errors.room_type_id}</span>}
        </div>
        <fieldset className="field form-wide status-field">
          <legend className="mono muted">Durum</legend>
          <div className="row">
            <label className="radio">
              <input type="radio" name="status" value="available" checked={form.status === 'available'} onChange={update} />
              Rezervasyona açık
            </label>
            <label className="radio">
              <input type="radio" name="status" value="maintenance" checked={form.status === 'maintenance'} onChange={update} />
              Bakımda (rezervasyona kapalı)
            </label>
          </div>
        </fieldset>
        <div className="field form-wide">
          <label htmlFor="o-desc">Açıklama (isteğe bağlı)</label>
          <textarea id="o-desc" name="description" className="input" maxLength={1000} placeholder="ör. Köşe oda, deniz manzaralı"
            value={form.description} onChange={update} aria-invalid={Boolean(errors.description)} />
          {errors.description && <span className="field-error">{errors.description}</span>}
        </div>
      </div>

      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Kaydediliyor…' : isNew ? 'Odayı ekle' : 'Kaydet'}</button>
        <Link to="/admin/odalar" className="btn btn-ghost">Vazgeç</Link>
      </div>
    </form>
  )
}
