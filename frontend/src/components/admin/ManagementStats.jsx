import CountUp from '../motion/CountUp'

export default function ManagementStats({ items }) {
    return (
        <section className="management-stats" aria-label="Summary">
            {items.map((item) => (
                <article className="management-stat" key={item.label}>
                    <span>{item.label}</span>
                    <strong>{typeof item.value === 'number' ? <CountUp value={item.value} /> : item.value}</strong>
                </article>
            ))}
        </section>
    )
}
