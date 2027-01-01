import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import NotificationBell from '../components/NotificationBell'
import AnimatedPage from '../components/motion/AnimatedPage'

export default function ResidentLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  function signOut() {
    localStorage.removeItem('sociohub_token')
    localStorage.removeItem('sociohub_user')
    window.location.href = '/login'
  }

  return (
    <div className="resident-layout-shell">
      <header className="resident-topbar">
        <div className="resident-topbar-main">
          <strong>
            My<span>Society</span>
          </strong>
          <div className="resident-header-actions">
            <NotificationBell />
            <button className="resident-signout" type="button" onClick={signOut}>Sign out</button>
            <button className="resident-menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} aria-controls="resident-navigation" onClick={() => setMenuOpen((open) => !open)}>
              <span /><span /><span />
            </button>
          </div>
        </div>

        <nav id="resident-navigation" className={menuOpen ? 'is-open' : ''} aria-label="Resident navigation">
          <div className="resident-mobile-menu-heading">
            <strong>My<span>Society</span></strong>
            <button type="button" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)}>×</button>
          </div>
          <NavLink to="/resident" onClick={() => setMenuOpen(false)}>
            Overview
          </NavLink>

          <NavLink to="/resident/my-flat" onClick={() => setMenuOpen(false)}>
            My flat
          </NavLink>

          <NavLink to="/resident/my-parking" onClick={() => setMenuOpen(false)}>
            Parking
          </NavLink>

          <NavLink to="/resident/maintenance" onClick={() => setMenuOpen(false)}>
            Maintenance
          </NavLink>

          <NavLink to="/resident/complaints" onClick={() => setMenuOpen(false)}>
            Complaints
          </NavLink>

          <NavLink to="/resident/announcements" onClick={() => setMenuOpen(false)}>
            Announcements
          </NavLink>

          <NavLink to="/resident/community" onClick={() => setMenuOpen(false)}>
            Community
          </NavLink>

          <NavLink to="/resident/visitors" onClick={() => setMenuOpen(false)}>
            Visitors
          </NavLink>
          <NavLink to="/resident/watchmen" onClick={() => setMenuOpen(false)}>
            Watchmen
          </NavLink>

          <NavLink to="/resident/profile" onClick={() => setMenuOpen(false)}>
            Profile
          </NavLink>
          <button className="resident-mobile-signout" type="button" onClick={signOut}>Sign out</button>
        </nav>
        {menuOpen && <button className="resident-drawer-backdrop" type="button" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />}
      </header>

        <main>
        <AnimatedPage><Outlet /></AnimatedPage>
      </main>
    </div>
  )
}
