import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BillStatus from '../../../components/maintenance/BillStatus'
import { loadImageSource, structureApi } from '../../../services/api'
import './maintenance.css'

const money = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const dateTime = (value) => value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value)) : '—'
const date = (value) => value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' }).format(new Date(value)) : '—'
const getSignedInResident = () => {
  try { return JSON.parse(localStorage.getItem('sociohub_user') || 'null') } catch { return null }
}

function SocietyQrImage({ path }) {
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
  return path && loadedImage.path === path ? <img className="resident-upi-qr" src={loadedImage.source} alt="Society UPI QR code" /> : null
}

export default function BillDetails() {
  const { id } = useParams()
  const [bill, setBill] = useState(null)
  const [payment, setPayment] = useState(null)
  const [pendingPayment, setPendingPayment] = useState(null)
  const [society, setSociety] = useState(null)
  const [resident, setResident] = useState(getSignedInResident)
  const [error, setError] = useState('')
  const [paying, setPaying] = useState(false)
  const [upiReference, setUpiReference] = useState('')
  const [submittingReference, setSubmittingReference] = useState(false)
  const [upiIdCopied, setUpiIdCopied] = useState(false)

  useEffect(() => {
    structureApi.getMyBill(id)
      .then((result) => {
        setBill(result.bill)
        setPayment(result.payment)
        setPendingPayment(result.pendingPayment)
        setSociety(result.society)
        setResident(result.resident)
      })
      .catch((requestError) => setError(requestError.message))
  }, [id])

  function payNow() {
    setError('')
    if (!society?.paymentUpiId) {
      setError('Society management has not added a UPI ID yet. Please contact your society admin.')
      return
    }
    setPaying(true)
    const billReference = `BILL-${String(bill._id).slice(-8).toUpperCase()}`
    const paymentUrl = `upi://pay?${new URLSearchParams({
      pa: society.paymentUpiId.trim(),
      pn: society.name || 'Society',
      tr: String(bill._id),
      am: Number(bill.totalAmount).toFixed(2),
      cu: 'INR',
      tn: `${billReference} ${bill.billingPeriod}`,
    }).toString()}`
    window.location.href = paymentUrl
    window.setTimeout(() => setPaying(false), 1500)
  }

  async function copyUpiId() {
    const value = society?.paymentUpiId?.trim()
    if (!value) return
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value)
      } else {
        const input = document.createElement('textarea')
        input.value = value
        input.setAttribute('readonly', '')
        input.style.position = 'fixed'
        input.style.opacity = '0'
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        input.remove()
      }
      setUpiIdCopied(true)
      window.setTimeout(() => setUpiIdCopied(false), 1800)
    } catch {
      setError('Copy failed. Select the society UPI ID and copy it manually.')
    }
  }

  async function submitUpiReference(event) {
    event.preventDefault()
    setError('')
    setSubmittingReference(true)
    try {
      const result = await structureApi.submitMyBillUpiReference(id, upiReference)
      setPendingPayment(result.pendingPayment)
      setUpiReference('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmittingReference(false)
    }
  }

  const flat = bill?.flatId
  const flatLabel = flat ? `${flat.wingId?.name ? `Wing ${flat.wingId.name} · ` : ''}${flat.number}` : '—'

  return (
    <section className="resident-page">
      <Link className="back-link" to="/resident/maintenance">← All bills</Link>
      <p className="page-kicker">Society payments</p>
      <h1>{payment ? 'Payment receipt' : 'Maintenance bill'}</h1>
      <p className="resident-intro">{payment ? 'Your payment has been recorded. Keep this receipt for your records.' : 'Review your bill details before completing payment.'}</p>
      {error && <p className="form-error">{error}</p>}

      {bill && <article className="detail-panel maintenance-document" id="maintenance-receipt">
        <header className="document-brand">
          <div className="document-brand-mark">SH</div>
          <div>
            <p className="page-kicker">{payment ? 'Official payment receipt' : 'Maintenance invoice'}</p>
            <h2>{society?.name || 'Society'}</h2>
            {society?.address && <p>{society.address}</p>}
            {(society?.contactPhone || society?.contactEmail) && <p>{[society.contactPhone, society.contactEmail].filter(Boolean).join(' · ')}</p>}
          </div>
          <BillStatus status={bill.status} />
        </header>

        <div className="document-meta-grid">
          <div><span>{payment ? 'Receipt number' : 'Bill reference'}</span><strong>{payment ? `RCT-${String(payment._id).slice(-8).toUpperCase()}` : `BILL-${String(bill._id).slice(-8).toUpperCase()}`}</strong></div>
          <div><span>Billing period</span><strong>{bill.billingPeriod}</strong></div>
          <div><span>Bill issued</span><strong>{date(bill.createdAt)}</strong></div>
          <div><span>Due date</span><strong>{date(bill.dueDate)}</strong></div>
        </div>

        <div className="document-parties">
          <div><span>Bill to</span><strong>{resident?.name || 'Resident'}</strong><p>{resident?.email || '—'}</p><p>{resident?.phone || '—'}</p></div>
          <div><span>Property</span><strong>{flatLabel}</strong><p>{resident?.role === 'TENANT' ? 'Resident · Tenant' : 'Resident · Owner'}</p></div>
        </div>

        <div className="document-lines">
          <div className="document-table-head"><span>Description</span><span>Amount</span></div>
          <div><span>Society maintenance · {bill.billingPeriod}</span><strong>{money(bill.maintenanceAmount)}</strong></div>
          {Number(bill.fineAmount) > 0 && <div><span>Late payment charge</span><strong>{money(bill.fineAmount)}</strong></div>}
          <div className="document-total"><span>Total {payment ? 'paid' : 'due'}</span><strong>{money(bill.totalAmount)}</strong></div>
        </div>

        {payment ? <section className="receipt-payment-info">
          <div className="receipt-success-mark">✓</div>
          <div className="receipt-payment-heading"><strong>Payment successful</strong><span>Paid on {dateTime(payment.paidAt)}</span></div>
          <div className="receipt-payment-grid">
            <div><span>Transaction ID</span><strong>{payment.upiReference || payment.transactionId}</strong></div>
            <div><span>Payment method</span><strong>UPI</strong></div>
            <div><span>Received by</span><strong>{society?.name || 'Society management'}</strong></div>
            <div><span>Payment status</span><strong>Successful</strong></div>
          </div>
        </section> : <div className="bill-payment-note">
          <strong>Pay the society directly by UPI</strong>
          <span>Amount payable: {money(bill.totalAmount)}</span>
          <span>The UPI app opens with the society and bill amount filled in. The bill stays unpaid until society management verifies the payment.</span>
          {society?.paymentUpiId && <div className="upi-payee-row"><span>Payee UPI ID: <strong>{society.paymentUpiId}</strong></span><button type="button" className="secondary-button" onClick={copyUpiId}>{upiIdCopied ? 'Copied' : 'Copy UPI ID'}</button></div>}
          {society?.paymentUpiId && <span>If Pay Now is declined, open your UPI app, choose Pay to UPI ID, paste this ID, and enter {money(bill.totalAmount)}. Add {`BILL-${String(bill._id).slice(-8).toUpperCase()}`} as the note.</span>}
          {society?.paymentQrUrl && <span>If you scan the backup QR, check that the amount is {money(bill.totalAmount)} before paying.</span>}
          <SocietyQrImage path={society?.paymentQrUrl} />
        </div>}

        {!payment && pendingPayment && <section className="upi-submission-note" role="status">
          <strong>UPI payment reference submitted</strong>
          <span>Reference: {pendingPayment.upiReference}</span>
          <span>Society management will verify the payment and update this bill.</span>
        </section>}

        {!payment && bill.status !== 'PAID' && <form className="upi-reference-form" onSubmit={submitUpiReference}>
          <label htmlFor="upi-reference">Already paid? Enter the UPI transaction reference</label>
          <input id="upi-reference" value={upiReference} onChange={(event) => setUpiReference(event.target.value)} minLength="6" maxLength="64" autoCapitalize="characters" required />
          <button type="submit" className="secondary-button" disabled={submittingReference}>{submittingReference ? 'Submitting…' : 'Submit for society verification'}</button>
        </form>}

        <footer className="document-footer"><span>This is a computer-generated {payment ? 'receipt' : 'bill'} from MySociety.</span><button type="button" className="secondary-button receipt-print-button" onClick={() => window.print()}>Download PDF</button></footer>
        {!payment && bill.status !== 'PAID' && <button type="button" className="primary-button payment-placeholder" onClick={payNow} disabled={paying || !society || Boolean(pendingPayment)}>{paying ? 'Opening UPI app…' : pendingPayment ? 'UPI payment awaiting verification' : `Pay ${money(bill.totalAmount)} with UPI`}</button>}
      </article>}
    </section>
  )
}
