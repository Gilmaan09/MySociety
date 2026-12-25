export default function ManagementStats({ items }) {
    return (
        <section className="management-stats" aria-label="Summary">
            {items.map((item) => (
                <article className="management-stat" key={item.label}>
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                </article>
            ))}
        </section>
    )
}