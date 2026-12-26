import { useEffect, useState } from 'react'
import SocietyCard from '../../components/society/SocietyCard'
import { loadImageSource, structureApi, uploadImage } from '../../services/api'
import './admin.css'

const emptySociety = { name: '', address: '', totalWings: 0, totalFlats: 0 }

function SocietyQrPreview({ path }) {
  const [loadedImage, setLoadedImage] = useState({ path: '', source: '' })
  useEffect(() => {
    let active = true
    let objectUrl = ''
    if (path) loadImageSource(path).then((url) => {
      objectUrl = url
      if (active) setLoadedImage({ path, source: url })
    }).catch(() => undefined)
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [path])
  return path && loadedImage.path === path ? <img className="society-upi-qr-preview" src={loadedImage.source} alt="Society UPI QR code" /> : null
}

export default function Society() {
  const [society, setSociety] = useState(null)
  const [form, setForm] = useState(emptySociety)
  const [error, setError] = useState('')
  const [uploadingQr, setUploadingQr] = useState(false)
  const [removingQr, setRemovingQr] = useState(false)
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

  async function uploadSocietyQr(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    setUploadingQr(true)
    try {
      const result = await uploadImage(file)
      setForm((current) => ({ ...current, paymentQrUrl: result.url }))
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setUploadingQr(false)
      event.target.value = ''
    }
  }

  async function removeSocietyQr() {
    if (!society?._id || removingQr) return
    setError('')
    setRemovingQr(true)
    try {
      const result = await structureApi.removeSocietyQr(society._id)
      setSociety(result.society)
      setForm((current) => ({ ...current, paymentQrUrl: '' }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setRemovingQr(false)
    }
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
        paymentUpiId: (form.paymentUpiId || '').trim(),
        paymentQrUrl: form.paymentQrUrl || '',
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
          <div className="society-payment-settings">
            <p className="card-kicker">Resident payments</p>
            <label>
              Society UPI ID
              <input name="paymentUpiId" value={form.paymentUpiId || ''} onChange={updateField} placeholder="society@bank" autoCapitalize="none" />
            </label>
            <small>Residents’ Pay Now button opens a UPI app with this payee and the bill amount filled in.</small>
            <label>
              Society UPI QR (optional fallback)
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadSocietyQr} disabled={uploadingQr || !society} />
            </label>
            {!society && <small>Create the society before uploading its QR image.</small>}
            {uploadingQr && <small>Uploading QR…</small>}
            {form.paymentQrUrl && <div className="society-qr-preview-wrap">
              <SocietyQrPreview path={form.paymentQrUrl} />
              <button type="button" className="society-qr-remove" aria-label="Remove society UPI QR" title="Remove QR" onClick={removeSocietyQr} disabled={removingQr || uploadingQr}>×</button>
            </div>}
            {removingQr && <small>Removing QR…</small>}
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
