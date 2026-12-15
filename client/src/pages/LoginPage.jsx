// Giris ekrani: e-posta + sifre. Basarili giriste kullanicinin gelmek istedigi sayfaya donulur.
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import usePageTitle from '../hooks/usePageTitle'

export default function LoginPage() {
  usePageTitle('Giriş')
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/'

  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={from} replace />

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setFieldErrors({})
    setSubmitting(true)
    try {
      await login(form.email, form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
      if (err.fieldErrors) setFieldErrors(err.fieldErrors())
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="container page auth-page">
      <div className="stack">
        <h1>Tekrar hoş geldiniz</h1>
        <p className="muted">Rezervasyonlarınızı görmek ve yeni oda ayırtmak için giriş yapın.</p>
      </div>

      <form className="card stack" onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <div className="field">
          <label htmlFor="email">E-posta</label>
          <input id="email" name="email" type="email" className="input" autoComplete="email" required
            value={form.email} onChange={update} aria-invalid={Boolean(fieldErrors.email)} />
          {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
        </div>

        <div className="field">
          <label htmlFor="password">Şifre</label>
          <input id="password" name="password" type="password" className="input" autoComplete="current-password" required
            value={form.password} onChange={update} aria-invalid={Boolean(fieldErrors.password)} />
          {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Giriş yapılıyor…' : 'Giriş yap'}
        </button>
        <p className="muted auth-switch">Hesabınız yok mu? <Link to="/kayit" state={location.state}>Kayıt olun</Link></p>
      </form>
    </section>
  )
}
