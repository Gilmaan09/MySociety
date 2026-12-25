import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { apiRequest } from '../services/api'
import './login.css'

export default function Login() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [form, setForm] = useState({
    email: '',
    password: ''
  })

  const [error, setError] = useState('')
  const [mode, setMode] = useState('login')
  const [resetForm, setResetForm] = useState({ email: '', otp: '', newPassword: '' })
  const [resetMessage, setResetMessage] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')

    try {
      const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(form)
      })

      localStorage.setItem('sociohub_token', result.token)
      localStorage.setItem(
        'sociohub_user',
        JSON.stringify(result.user)
      )

      if (result.user.societyId) {
        localStorage.setItem(
          'sociohub_society_id',
          result.user.societyId
        )
      }

      // Force residents to change their temporary password
      if (
        (result.user.role === 'OWNER' ||
          result.user.role === 'TENANT') &&
        result.user.mustChangePassword
      ) {
        navigate('/resident/profile?changePassword=1')
        return
      }

      // Redirect according to role
      if (result.user.role === 'ADMIN') {
        navigate('/admin/dashboard')
      } else if (
        result.user.role === 'OWNER' ||
        result.user.role === 'TENANT'
      ) {
        navigate('/resident')
      } else if (result.user.role === 'WATCHMAN') {
        navigate('/watchman')
      } else {
        navigate('/')
      }

    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function requestResetCode(event) {
    event.preventDefault()
    setError('')
    setResetMessage('')
    try {
      const result = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetForm.email }),
      })
      setResetMessage(result.message)
      setMode('reset')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function resetPassword(event) {
    event.preventDefault()
    setError('')
    setResetMessage('')
    try {
      const result = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(resetForm),
      })
      setResetMessage(result.message)
      setForm({ email: resetForm.email, password: '' })
      setMode('login')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <main className="login-page">

      <div className="login-card">

        <Link className="auth-close" to="/" aria-label="Return to home" title="Return to home">
          <span aria-hidden="true">×</span>
        </Link>

        <strong className="login-brand">
          My<span>Society</span>
        </strong>

        <p className="page-kicker">
          Community access
        </p>

        <h1>{mode === 'login' ? 'Welcome back' : mode === 'request' ? 'Forgot password?' : 'Enter your code'}</h1>

        <p>
          {mode === 'login'
            ? 'Sign in to access your society space.'
            : mode === 'request'
              ? 'Enter the email address registered with your society account.'
              : `If this email is registered, a 6-digit code has been sent to ${resetForm.email}.`}
        </p>

        {searchParams.get('registered') && (
          <div className="success-message">
            Registration successful. You can now sign in.
          </div>
        )}

        {error && (
          <div className="form-error">
            {error}
          </div>
        )}
        {resetMessage && <div className="success-message">{resetMessage}</div>}

        {mode === 'login' && <form onSubmit={submit}>

          <label>
            Email

            <input
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm({
                  ...form,
                  email: event.target.value
                })
              }
              required
            />
          </label>

          <label>
            Password

            <input
              type="password"
              value={form.password}
              onChange={(event) =>
                setForm({
                  ...form,
                  password: event.target.value
                })
              }
              required
            />
          </label>

          <button
            className="primary-button"
            type="submit"
          >
            Sign in
          </button>
          <button className="login-text-button" type="button" onClick={() => { setError(''); setResetMessage(''); setResetForm({ ...resetForm, email: form.email }); setMode('request') }}>
            Forgot password?
          </button>
        </form>}

        {mode === 'request' && <form onSubmit={requestResetCode}>
          <label>Email<input type="email" value={resetForm.email} onChange={(event) => setResetForm({ ...resetForm, email: event.target.value })} required /></label>
          <button className="primary-button" type="submit">Send reset code</button>
          <button className="login-text-button" type="button" onClick={() => { setError(''); setMode('login') }}>Back to sign in</button>
        </form>}

        {mode === 'reset' && <form onSubmit={resetPassword}>
          <label>6-digit code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" value={resetForm.otp} onChange={(event) => setResetForm({ ...resetForm, otp: event.target.value })} required /></label>
          <label>New password<input type="password" minLength="6" autoComplete="new-password" value={resetForm.newPassword} onChange={(event) => setResetForm({ ...resetForm, newPassword: event.target.value })} required /></label>
          <button className="primary-button" type="submit">Reset password</button>
          <button className="login-text-button" type="button" onClick={() => { setError(''); setMode('request') }}>Request another code</button>
        </form>}

        {mode === 'login' && <p className="login-switch">
          New to MySociety?{' '}
          <Link to="/register">
            Create an account
          </Link>
        </p>}

      </div>

    </main>
  )
}
