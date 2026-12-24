export default function FlatCard({ flat, onEdit, onDelete }) {
  return (
    <article className="structure-card compact-card management-card flat-card">
      <div><p className="card-kicker">{flat.wingId?.name || 'Flat'}</p><h3>{flat.number}</h3></div>
      <div className="flat-card-details"><span>{flat.floor} floor</span><span>{flat.type || 'Type not set'}</span><span>{flat.area ? `${flat.area} sq. ft.` : 'Area not set'}</span></div>
      <div className="assignment-list"><span>Owner <strong>{flat.ownerId?.name || 'Unassigned'}</strong></span><span>Tenant <strong>{flat.tenantId?.name || 'None'}</strong></span></div>
      <div className="card-actions"><button type="button" className="secondary-button" onClick={() => onEdit(flat)}>Edit</button><button type="button" className="danger-button" onClick={() => onDelete(flat)}>Delete</button></div>
    </article>
  )
}
