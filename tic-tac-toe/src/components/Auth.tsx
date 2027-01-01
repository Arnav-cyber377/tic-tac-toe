import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../api/gameApi'

function fieldError(message: string | null): string {
  if (!message) return ''
  if (message.toLowerCase().includes('invalid login')) return 'Wrong email or password'
  if (message.toLowerCase().includes('already registered')) return 'That email already has an account — sign in instead'
  if (message.toLowerCase().includes('email not confirmed')) return 'Please confirm your email address before signing in'
  if (message.toLowerCase().includes('password')) return 'Password must be at least 6 characters'
  return message
}

interface Props {
  onGuest: () => void
}

export default function Auth({ onGuest }: Props) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [awaitingConfirm, setAwaitingConfirm] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({ email, password })
        if (authError) throw authError
        if (!data.session) { setAwaitingConfirm(true); return }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
        if (authError) throw authError
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setBusy(false)
    }
  }

  const isSignup = mode === 'signup'

  if (awaitingConfirm) {
    return (
      <main className="auth-wrap">
        <div className="auth-card">
          <h1 className="auth-title">X vs O</h1>
          <p className="auth-subtitle">Check your email</p>
          <p className="auth-confirm-msg">
            We sent a confirmation link to <strong>{email}</strong>.{' '}
            Click it to activate your account, then come back and sign in.
          </p>
          <button type="button" className="auth-toggle"
            onClick={() => { setAwaitingConfirm(false); setMode('signin') }}>
            Back to sign in
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}
        aria-label="Sign in or create an account" aria-busy={busy}>
        <h1 className="auth-title">X vs O</h1>
        <p className="auth-subtitle">
          {isSignup ? 'Create an account to save your games' : 'Sign in to load your record and history'}
        </p>

        <div className="auth-field">
          <label htmlFor="auth-email">Email</label>
          <input id="auth-email" className="auth-input" type="email"
            autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} required />
        </div>

        <div className="auth-field">
          <label htmlFor="auth-password">Password</label>
          <input id="auth-password" className="auth-input" type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={6} value={password}
            onChange={(e) => setPassword(e.target.value)} required />
        </div>

        {error && <p className="auth-error" role="alert">{fieldError(error)}</p>}

        <button type="submit" className="auth-submit" disabled={busy}>
          {busy ? 'Please wait...' : isSignup ? 'Create account' : 'Sign in'}
        </button>

        <button type="button" className="auth-toggle"
          onClick={() => { setMode(isSignup ? 'signin' : 'signup'); setError(null) }}>
          {isSignup ? 'Already have an account? Sign in' : 'New here? Create an account'}
        </button>

        <div className="auth-divider" aria-hidden="true"><span>or</span></div>

        <button type="button" className="auth-guest-btn" onClick={onGuest}
          aria-label="Continue as guest to play Two Player or vs AI without an account">
          Continue as Guest
        </button>
        <p className="auth-guest-note">
          Two Player &amp; vs AI only &mdash; no history saved
        </p>
      </form>
    </main>
  )
}