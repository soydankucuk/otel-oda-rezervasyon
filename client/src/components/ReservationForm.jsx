// Oda detayindaki rezervasyon formu. Toplam fiyat burada yalnizca BILGI icin hesaplanir;
// kaydedilen fiyati sunucu kendisi hesaplar (istemciden gelen fiyata guvenilmez).
import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatPrice, isoDate, nightsBetween } from '../utils/format'

export default function ReservationForm({ room }) {
  const type = room.roomType
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()

  // Listeden tarih/kisi secilerek gelindiyse form dolu baslar
  const [form, setForm] = useState({
    check_in: params.get('check_in') || '',
    check_out: params.get('check_out') || '',
    guest_count: params.get('guests') || '1',
  })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const nights = nightsBetween(form.check_in, form.check_out)
  const total = nights * Number(type.price_per_night)
  const closed = room.status !== 'available'

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const check = () => {
    const found = {}
    if (!form.check_in) found.check_in = 'Giriş tarihini seçin'
    else if (form.check_in < isoDate()) found.check_in = 'Giriş tarihi geçmişte olamaz'
    if (!form.check_out) found.check_out = 'Çıkış tarihini seçin'
    else if (form.check_in && form.check_out <= form.check_in) found.check_out = 'Çıkış tarihi girişten sonra olmalı'
    else if (nights > 30) found.check_out = 'En fazla 30 gece rezervasyon yapılabilir'
    const g = Number(form.guest_count)
    if (!Number.isInteger(g) || g < 1) found.guest_count = 'En az 1 kişi'
    else if (g > type.capacity) found.guest_count = `Bu oda en fazla ${type.capacity} kişiliktir`
    return found
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const found = check()
    setErrors(found)
    if (Object.keys(found).length) return

    setSubmitting(true)
    try {
      await api('/reservations', {
        method: 'POST',
        body: { room_id: room.id, check_in: form.check_in, check_out: form.check_out, guest_count: Number(form.guest_count) },
      })
      navigate('/rezervasyonlarim', { state: { flash: `Oda ${room.room_number} için rezervasyonunuz oluşturuldu.` } })
    } catch (err) {
      // 409: oda o tarihlerde dolu; 400: kurallara uymayan veri
      setError(err.status === 409 ? 'Bu oda seçtiğiniz tarihlerde dolu. Başka tarih deneyin.' : err.message)
      if (err.fieldErrors) setErrors(err.fieldErrors())
    } finally {
      setSubmitting(false)
    }
  }

  if (closed) {
    return <p className="alert alert-error">Bu oda şu an bakımda olduğu için rezervasyona kapalı.</p>
  }

  if (!user) {
    return (
      <div className="stack">
        <p className="muted">Rezervasyon yapmak için giriş yapın.</p>
        <Link to="/giris" state={{ from: location.pathname + location.search }} className="btn btn-primary">Giriş yap ve ayırt</Link>
      </div>
    )
  }

  return (
    <form className="stack" onSubmit={handleSubmit} noValidate>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <div className="booking-dates">
        <div className="field">
          <label htmlFor="r-in">Giriş</label>
          <input id="r-in" name="check_in" type="date" className="input" min={isoDate()}
            value={form.check_in} onChange={update} aria-invalid={Boolean(errors.check_in)} />
          {errors.check_in && <span className="field-error">{errors.check_in}</span>}
        </div>
        <div className="field">
          <label htmlFor="r-out">Çıkış</label>
          <input id="r-out" name="check_out" type="date" className="input" min={form.check_in || isoDate(1)}
            value={form.check_out} onChange={update} aria-invalid={Boolean(errors.check_out)} />
          {errors.check_out && <span className="field-error">{errors.check_out}</span>}
        </div>
      </div>
      <div className="field">
        <label htmlFor="r-guests">Kişi sayısı (en fazla {type.capacity})</label>
        <input id="r-guests" name="guest_count" type="number" min="1" max={type.capacity} className="input"
          value={form.guest_count} onChange={update} aria-invalid={Boolean(errors.guest_count)} />
        {errors.guest_count && <span className="field-error">{errors.guest_count}</span>}
      </div>

      <dl className="price-summary" aria-live="polite">
        <div><dt className="muted">{formatPrice(type.price_per_night)} × {nights} gece</dt><dd>{formatPrice(total)}</dd></div>
        <div className="price-total"><dt>Toplam</dt><dd>{formatPrice(total)}</dd></div>
      </dl>

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? 'Ayırtılıyor…' : 'Rezervasyon yap'}
      </button>
      <p className="muted mono small-note">Ödeme otelde girişte alınır.</p>
    </form>
  )
}
