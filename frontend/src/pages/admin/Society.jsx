import { useEffect, useState } from 'react'
import SocietyCard from '../../components/society/SocietyCard'
import { structureApi } from '../../services/api'
import './admin.css'

const emptySociety = { name: '', address: '', totalWings: 0, totalFlats: 0 }

export default function Society() {
  const [society, setSociety] = useState(null)
  const [form, setForm] = useState(emptySociety)
  const [error, setError] = useState('')
  const societyId = localStorage.getItem('sociohub_society_id')

  useEffect(() => {
    if (!societyId) return
    structureApi.getSociety(societyId).then(({ society: current }) => {
      setSociety(current)
      setForm(current)
    }).catch((requestError) => setError(requestError.message))
  }, [societyId])

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function saveSociety(event) {
    event.preventDefault()
    setError('')
    try {
      const payload = {
        name: form.name.trim(),
        address: form.address.trim(),
        totalWings: Number(form.totalWings || 0),
        totalFlats: Number(form.totalFlats || 0),
      }
      const result = society ? await structureApi.updateSociety(society._id, payload) : await structureApi.createSociety(payload)
      setSociety(result.society)
      setForm(result.society)
      localStorage.setItem('sociohub_society_id', result.society._id)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <section className="admin-page society-details-page">
      <header className="admin-header">
        <div>
          <p className="page-kicker">Society management</p>
          <h1>Society details</h1>
          <p>Keep your community’s core details clear and up to date.</p>
        </div>
      </header>
      {error && <p className="form-error">{error}</p>}
      <div className="society-details-layout">
        <form className="admin-form society-editor" onSubmit={saveSociety}>
          <div className="society-editor-heading">
            <p className="card-kicker">Basic information</p>
            <h2>{society ? 'Society profile' : 'Create your society'}</h2>
            <p>These details identify your community across SocioHub.</p>
          </div>
          <label>
            Society name
            <input name="name" value={form.name} onChange={updateField} required />
          </label>
          <label>
            Address
            <textarea name="address" value={form.address} onChange={updateField} required />
          </label>
          <div className="form-row">
            <label>
              Total wings
              <input name="totalWings" type="number" min="0" value={form.totalWings} onChange={updateField} />
            </label>
            <label>
              Total flats
              <input name="totalFlats" type="number" min="0" value={form.totalFlats} onChange={updateField} />
            </label>
          </div>
          <button className="primary-button" type="submit">
            {society ? 'Save changes' : 'Create society'}
          </button>
        </form>
        <SocietyCard society={form} />
      </div>
    </section>
  )
}
