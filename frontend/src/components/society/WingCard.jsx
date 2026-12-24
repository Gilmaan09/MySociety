export default function WingCard({ wing, onEdit, onDelete }) {
  return (
    <article className="structure-card compact-card management-card wing-card">
      <div className="management-card-heading">
        <div><p className="card-kicker">Residential building</p><h3>{wing.name}</h3></div>
        <span className="management-card-count"><strong>{wing.totalFloors || 0}</strong><small>floors</small></span>
      </div>
      {wing.description && <p className="management-card-description">{wing.description}</p>}
      <div className="card-actions"><button type="button" className="secondary-button" onClick={() => onEdit(wing)}>Edit</button><button type="button" className="danger-button" onClick={() => onDelete(wing)}>Delete</button></div>
    </article>
  )
}
