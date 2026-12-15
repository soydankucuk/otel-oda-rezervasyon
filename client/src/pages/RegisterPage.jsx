// Kayit ekrani. Tarayicida hizli on kontrol yapilir (kullanici beklemesin diye);
// asil dogrulama yine sunucuda yapilir ve sunucunun hatalari da alan altinda gosterilir.
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import usePageTitle from '../hooks/usePageTitle'

function validate(form) {
  const errors = {}
  if (form.full_name.trim().length < 2) errors.full_name = 'Ad soyad en az 2 karakter olmalı'
  if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'Geçerli bir e-posta girin'
  if (form.password.length < 8) errors.password = 'Şifre en az 8 karakter olmalı'
  else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) errors.password = 'Şifre en az bir harf ve bir rakam içermeli'
  if (form.password !== form.password2) errors.password2 = 'Şifreler aynı değil'
  if (form.phone && !/^[0-9+ ]{7,20}$/.test(form.phone)) errors.phone = 'Telefon yalnızca rakam, boşluk ve + içerebilir'
  return errors
}

const FIELDS = [
  { name: 'full_name', label: 'Ad soyad', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'E-posta', type: 'email', autoComplete: 'email' },
  { name: 'phone', label: 'Telefon (isteğe bağlı)', type: 'tel', autoComplete: 'tel' },
  { name: 'password', label: 'Şifre', type: 'password', autoComplete: 'new-password', hint: 'En az 8 karakter, bir harf ve bir rakam' },
  { name: 'password2', label: 'Şifre (tekrar)', type: 'password', autoComplete: 'new-password' },
]

export default function RegisterPage() {
  usePageTitle('Kayıt ol')
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/'

  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', password2: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={from} replace />

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return

    setSubmitting(true)
    try {
      const { password2: _, ...payload } = form
      await register(payload)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
      if (err.fieldErrors) setErrors(err.fieldErrors())
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="container page auth-page">
      <div className="stack">
        <h1>Hesap oluşturun</h1>
        <p className="muted">Bir dakikada kayıt olun, odanızı hemen ayırtın.</p>
      </div>

      <form className="card stack" onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert-error" role="alert">{error}</div>}

        {FIELDS.map((f) => (
          <div className="field" key={f.name}>
            <label htmlFor={f.name}>{f.label}</label>
            <input id={f.name} name={f.name} type={f.type} className="input" autoComplete={f.autoComplete}
              value={form[f.name]} onChange={update} aria-invalid={Boolean(errors[f.name])}
              aria-describedby={f.hint ? `${f.name}-hint` : undefined} />
            {f.hint && !errors[f.name] && <span id={`${f.name}-hint`} className="muted auth-switch">{f.hint}</span>}
            {errors[f.name] && <span className="field-error">{errors[f.name]}</span>}
          </div>
        ))}

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Hesap oluşturuluyor…' : 'Kayıt ol'}
        </button>
        <p className="muted auth-switch">Zaten hesabınız var mı? <Link to="/giris" state={location.state}>Giriş yapın</Link></p>
      </form>
    </section>
  )
}
