// Tum sayfalarda ortak: ust menu + sayfa icerigi + alt bilgi
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Layout() {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <>
      <a href="#icerik" className="skip-link">İçeriğe geç</a>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="logo">
            <span className="logo-mark" aria-hidden="true">H</span>
            Otel Rezervasyon
          </Link>
          <nav className="nav" aria-label="Ana menü">
            <NavLink to="/" end>Odalar</NavLink>
            {user && <NavLink to="/rezervasyonlarim">Rezervasyonlarım</NavLink>}
            {isAdmin && <NavLink to="/admin">Yönetim</NavLink>}
            {user ? (
              <>
                <span className="nav-user mono">{user.full_name}</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>Çıkış</button>
              </>
            ) : (
              <>
                <NavLink to="/giris">Giriş</NavLink>
                <Link to="/kayit" className="btn btn-secondary btn-sm">Kayıt ol</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="icerik">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container muted mono">BMB315 Web Programlama · Otel Oda Rezervasyon Sistemi</div>
      </footer>
    </>
  )
}
