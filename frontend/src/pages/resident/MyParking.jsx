import { useEffect, useState } from 'react'
import { structureApi } from '../../services/api'
import './resident.css'

export default function MyParking() {
  const [flat, setFlat] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { structureApi.getMyFlat().then(({ flat: currentFlat }) => setFlat(currentFlat)).catch((requestError) => setError(requestError.message)) }, [])
  return (
    <section className="resident-page resident-property-page">
      <p className="page-kicker">Your property</p>
      <h1>My parking</h1>
      <p className="resident-intro">Parking spaces currently linked to your home.</p>
      {error && <p className="form-error">{error}</p>}
      <div className="parking-list">
        {flat?.parkingIds?.length ? flat.parkingIds.map((parking) => (
          <article className="detail-panel resident-parking-card" key={parking._id}>
            <p className="page-kicker">{parking.type} parking</p>
            <strong>{parking.slotNumber}</strong>
            <span className={`resident-parking-status ${(parking.status || 'AVAILABLE').toLowerCase()}`}>{parking.status || 'Available'}</span>
            <p>Assigned to {flat.wingId?.name}-{flat.number}</p>
          </article>
        )) : <p className="empty-state">No parking slot has been assigned to your flat.</p>}
      </div>
    </section>
  )
}
