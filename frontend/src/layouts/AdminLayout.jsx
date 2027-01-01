import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/admin/Sidebar'
import AdminNavbar from '../components/admin/AdminNavbar'
import AnimatedPage from '../components/motion/AnimatedPage'
import './admin-layout.css'

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  return (
    <div className="admin-shell">
      <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      {menuOpen && <button className="admin-drawer-backdrop" type="button" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />}
      <div className="admin-main">
        <AdminNavbar menuOpen={menuOpen} onMenuClick={() => setMenuOpen((open) => !open)} />
        <main><AnimatedPage><Outlet /></AnimatedPage></main>
      </div>
    </div>
  )
}
