import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { structureApi } from '../../services/api'
import Reveal from '../../components/motion/Reveal'
import './resident.css'

export default function Dashboard() {
  const [flat, setFlat] = useState(null)
  const [bills, setBills] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [error, setError] = useState('')

  const user = JSON.parse(
    localStorage.getItem('sociohub_user') || '{}'
  )

  // =========================
  // DYNAMIC GREETING
  // =========================

  const getGreeting = () => {
    const hour = new Date().getHours()

    if (hour >= 5 && hour < 12) {
      return 'Good morning'
    }

    if (hour >= 12 && hour < 17) {
      return 'Good afternoon'
    }

    if (hour >= 17 && hour < 24) {
      return 'Good evening'
    }

    return 'Good morning'
  }

  useEffect(() => {
    let cancelled = false

    async function loadDashboard() {
      try {
        const [
          flatResult,
          billResult,
          announcementResult
        ] = await Promise.all([
          structureApi.getMyFlat(),
          structureApi.getMyBills(),
          structureApi.getMyAnnouncements()
        ])

        if (!cancelled) {
          setFlat(flatResult.flat)

          setBills(
            billResult.bills || []
          )

          setAnnouncements(
            announcementResult.announcements || []
          )
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError.message)
        }
      }
    }

    loadDashboard()

    return () => {
      cancelled = true
    }
  }, [])

  const parking = flat?.parkingIds?.[0]

  // Find the first bill that is not paid.
  const pendingBill = bills.find(
    (bill) =>
      bill.status !== 'PAID' &&
      bill.status !== 'CLOSED'
  )

  // Latest announcement
  const latestAnnouncement =
    announcements[0]

  return (
    <section className="resident-page resident-dashboard">
      <header className="resident-welcome">
        <div>
          <p className="page-kicker">Resident space</p>
          <h1>{getGreeting()}, {user.name || 'resident'}.</h1>
          <p className="resident-intro">Your home and community information, all in one place.</p>
        </div>
        <Link className="resident-primary-action" to="/resident/complaints/new">
          Raise a concern <span aria-hidden="true">→</span>
        </Link>
      </header>


      {/* ========================= */}
      {/* ERROR */}
      {/* ========================= */}

      {error && (
        <p className="form-error">
          {error}
        </p>
      )}


      {/* ========================= */}
      {/* HOME SUMMARY */}
      {/* ========================= */}

      <Reveal>
      <section className="resident-hero">
        <span className="resident-home-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3.5 10 8.5-7 8.5 7" />
            <path d="M5.5 9v11h13V9M9.5 20v-6h5v6" />
          </svg>
        </span>
        <div className="resident-home-copy">
          <span className="resident-home-eyebrow">Your home</span>
          <strong>{flat ? `${flat.wingId?.name}-${flat.number}` : 'Flat not assigned'}</strong>
          <span>
            {flat
              ? `${flat.floor}${flat.floor === 1 ? 'st' : flat.floor === 2 ? 'nd' : flat.floor === 3 ? 'rd' : 'th'} floor · ${flat.type || 'Home'}`
              : 'Contact society management to connect your home.'}
          </span>
        </div>
        {flat && <Link className="resident-home-link" to="/resident/my-flat">View flat details <span aria-hidden="true">→</span></Link>}
      </section>
      </Reveal>


      {/* ========================= */}
      {/* RESIDENT CARDS */}
      {/* ========================= */}

      <Reveal>
      <div className="resident-cards">

        {/* MY FLAT */}

        <Link to="/resident/my-flat">

          <span>
            My flat
          </span>

          <strong>
            {flat
              ? `${flat.wingId?.name}-${flat.number}`
              : 'Not assigned'}
          </strong>

          <small>
            {flat?.type ||
              'View property details'}
          </small>

        </Link>


        {/* MY PARKING */}

        <Link to="/resident/my-parking">

          <span>
            My parking
          </span>

          <strong>
            {parking?.slotNumber ||
              'Not assigned'}
          </strong>

          <small>
            {parking?.type ||
              'View parking details'}
          </small>

        </Link>


        {/* MAINTENANCE */}

        <Link
          to={
            pendingBill
              ? `/resident/maintenance/${pendingBill._id}`
              : '/resident/maintenance'
          }
        >

          <span>
            Maintenance
          </span>

          <strong>
            {pendingBill
              ? `₹${pendingBill.totalAmount.toLocaleString(
                'en-IN'
              )}`
              : 'No dues'}
          </strong>

          <small>
            {pendingBill
              ? `Due ${new Date(
                pendingBill.dueDate
              ).toLocaleDateString('en-IN')}`
              : 'All maintenance bills are clear'}
          </small>

        </Link>

      </div>
      </Reveal>


      {/* ========================= */}
      {/* LATEST ANNOUNCEMENT */}
      {/* ========================= */}

      <article className="announcement">

        <p className="page-kicker">
          Latest announcement
        </p>

        {latestAnnouncement ? (
          <>

            <h2>
              {latestAnnouncement.title}
            </h2>

            <p>
              {latestAnnouncement.description ||
                latestAnnouncement.content ||
                'View the announcement for more details.'}
            </p>

            <Link
              to={`/resident/announcements/${latestAnnouncement._id}`}
              className="text-button"
            >
              View announcement
            </Link>

          </>
        ) : (

          <>

            <h2>
              No announcements yet
            </h2>

            <p>
              There are no official announcements
              available for your society.
            </p>

          </>

        )}

      </article>

    </section>
  )
}
