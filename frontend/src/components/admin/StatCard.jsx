import CountUp from '../motion/CountUp'
import Skeleton from '../motion/Skeleton'

export default function StatCard({ label, value, detail, tone = '' }) {
  return <article className={`admin-stat-card ${tone}`}><span>{label}</span><strong>{value === null ? <Skeleton className="stat-value-skeleton" width="4.5rem" /> : <CountUp value={value} currency={tone === 'mint'} />}</strong><small>{detail}</small></article>
}
