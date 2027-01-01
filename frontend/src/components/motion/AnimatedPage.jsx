import { useLocation } from 'react-router-dom'

/** Gives each routed workspace page a short, reduced-motion-safe entrance. */
export default function AnimatedPage({ children }) {
  const location = useLocation()
  return (
    <div className="app-page-transition" key={location.pathname}>
      {children}
    </div>
  )
}
