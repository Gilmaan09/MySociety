export default function SocietyCard({ society }) {
  const societyName = society.name?.trim() || 'Your society name'
  const societyAddress = society.address?.trim() || 'Your society address will appear here.'

  return (
    <article className="society-preview">
      <div className="society-preview-banner">
        <span className="society-preview-mark" aria-hidden="true">{societyName.charAt(0).toUpperCase()}</span>
        <div>
          <span>COMMUNITY PROFILE</span>
          <strong>Society overview</strong>
        </div>
      </div>
      <div className="society-preview-content">
        <p className="card-kicker">Your community</p>
        <h2>{societyName}</h2>
        <p className="society-preview-address">{societyAddress}</p>
        <div className="society-preview-stats">
          <div><strong>{society.totalWings || 0}</strong><span>Wings</span></div>
          <div><strong>{society.totalFlats || 0}</strong><span>Flats</span></div>
        </div>
      </div>
    </article>
  )
}
