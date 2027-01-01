import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import NotificationBell from '../components/NotificationBell'
import AnimatedPage from '../components/motion/AnimatedPage'
import './watchman-layout.css'

export default function WatchmanLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const user = JSON.parse(
    localStorage.getItem('sociohub_user') || '{}'
  )

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  return (
    <div className="watchman-shell">
      <aside id="watchman-navigation" className={`watchman-sidebar ${menuOpen ? 'is-open' : ''}`}>
        <div className="watchman-brand">
          <span className="brand-mark">S</span>
          <span>
            My<span>Society</span>
          </span>
        </div>

        <p className="watchman-label">
          Security workspace
        </p>

        <nav>
          <NavLink to="/watchman" end onClick={() => setMenuOpen(false)}>
            Dashboard
          </NavLink>

          <NavLink to="/watchman/visitors" onClick={() => setMenuOpen(false)}>
            Visitors
          </NavLink>

          <NavLink to="/watchman/attendance" onClick={() => setMenuOpen(false)}>
            Attendance
          </NavLink>

          <NavLink to="/watchman/profile" onClick={() => setMenuOpen(false)}>
            Profile
          </NavLink>
        </nav>

        <div className="watchman-sidebar-bottom">
          <div className="watchman-user">
            <strong>{user.name || 'Watchman'}</strong>
            <small>Watchman</small>
          </div>

          <button
            type="button"
            className="watchman-signout"
            onClick={() => {
              localStorage.clear()
              window.location.href = '/login'
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      {menuOpen && <button className="watchman-drawer-backdrop" type="button" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />}

      <main className="watchman-main">
        <header className="watchman-navbar">
          <button className="watchman-menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} aria-controls="watchman-navigation" onClick={() => setMenuOpen((open) => !open)}>
            <span /><span /><span />
          </button>
          <div>
            <strong>Security</strong>
            <span>
              {user.name || 'Watchman'}
            </span>
          </div>
          <NotificationBell />
        </header>

        <main className="watchman-content">
          <AnimatedPage><Outlet /></AnimatedPage>
        </main>
      </main>
    </div>
  )
}
