function formatActivityTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const elapsed = Math.max(0, Date.now() - date.getTime())
  const minutes = Math.floor(elapsed / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(date)
}

export default function RecentActivity({ items = [], loading = false }) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <p className="admin-kicker">Workspace pulse</p>
          <h2>Recent activity</h2>
        </div>
      </div>
      <div className="activity-list" aria-live="polite">
        {loading && <p className="activity-empty">Loading recent activity…</p>}
        {!loading && items.length === 0 && <p className="activity-empty">No recent activity yet.</p>}
        {!loading && items.map((activity) => (
          <article key={activity.id}>
            <span className={`activity-dot ${activity.tone || ''}`} aria-hidden="true" />
            <div>
              <strong>{activity.title}</strong>
              <p>{activity.detail}</p>
            </div>
            <time dateTime={activity.createdAt} title={new Date(activity.createdAt).toLocaleString()}>
              {formatActivityTime(activity.createdAt)}
            </time>
          </article>
        ))}
      </div>
    </section>
  )
}
