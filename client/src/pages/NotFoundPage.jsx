import { Link } from 'react-router-dom'
import usePageTitle from '../hooks/usePageTitle'

export default function NotFoundPage() {
  usePageTitle('Sayfa bulunamadı')
  return (
    <section className="container page stack">
      <span className="chip">404</span>
      <h1>Aradığınız sayfa bulunamadı</h1>
      <p className="muted">Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.</p>
      <div><Link to="/" className="btn btn-primary">Odalara dön</Link></div>
    </section>
  )
}
