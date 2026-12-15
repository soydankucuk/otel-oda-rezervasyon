// Oda arama ve filtre formu. Degerler adres cubugunda (?q=...&guests=2) tutulur:
// sayfa yenilense ya da link paylasilsa da filtreler korunur.
// Adres degisince (ornegin geri tusu) RoomsPage bu bileseni key ile yeniden kurar, form da guncellenir.
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { isoDate, unescapeText } from '../utils/format'
import { FILTER_KEYS } from '../utils/filters'

export default function RoomFilters({ params, onApply }) {
  const [form, setForm] = useState(() => Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) || ''])))
  const [types, setTypes] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api('/room-types').then(setTypes).catch(() => setTypes([]))
  }, [])

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (Boolean(form.check_in) !== Boolean(form.check_out)) {
      setError('Müsaitlik için giriş ve çıkış tarihini birlikte seçin')
      return
    }
    if (form.check_in && form.check_out <= form.check_in) {
      setError('Çıkış tarihi girişten sonra olmalı')
      return
    }
    if (form.min_price && form.max_price && Number(form.min_price) > Number(form.max_price)) {
      setError('En düşük fiyat en yüksek fiyattan büyük olamaz')
      return
    }
    setError('')
    onApply(form)
  }

  const handleReset = () => {
    setError('')
    onApply({})
  }

  return (
    <form className="card filters" onSubmit={handleSubmit} role="search" aria-label="Oda arama">
      <div className="field filters-q">
        <label htmlFor="f-q">Ara</label>
        <input id="f-q" name="q" type="search" className="input" placeholder="Oda no veya açıklama (ör. 201)"
          maxLength={50} value={form.q} onChange={update} />
      </div>
      <div className="field">
        <label htmlFor="f-type">Oda tipi</label>
        <select id="f-type" name="room_type_id" className="input" value={form.room_type_id} onChange={update}>
          <option value="">Tümü</option>
          {types.map((t) => <option key={t.id} value={t.id}>{unescapeText(t.name)}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="f-in">Giriş</label>
        <input id="f-in" name="check_in" type="date" className="input" min={isoDate()} value={form.check_in} onChange={update} />
      </div>
      <div className="field">
        <label htmlFor="f-out">Çıkış</label>
        <input id="f-out" name="check_out" type="date" className="input" min={form.check_in || isoDate(1)} value={form.check_out} onChange={update} />
      </div>
      <div className="field">
        <label htmlFor="f-guests">Kişi</label>
        <input id="f-guests" name="guests" type="number" min="1" max="20" className="input" value={form.guests} onChange={update} />
      </div>
      <div className="field">
        <label htmlFor="f-min">En düşük ₺</label>
        <input id="f-min" name="min_price" type="number" min="0" step="50" className="input" value={form.min_price} onChange={update} />
      </div>
      <div className="field">
        <label htmlFor="f-max">En yüksek ₺</label>
        <input id="f-max" name="max_price" type="number" min="0" step="50" className="input" value={form.max_price} onChange={update} />
      </div>
      <div className="filters-actions">
        <button type="submit" className="btn btn-primary">Odaları göster</button>
        <button type="button" className="btn btn-ghost" onClick={handleReset}>Temizle</button>
      </div>
      {error && <div className="alert alert-error filters-error" role="alert">{error}</div>}
    </form>
  )
}
