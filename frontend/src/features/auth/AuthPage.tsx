import { useState, type FormEvent } from 'react'
import { requestPasswordReset, signIn, signUp } from '../../services/auth.service'

export default function AuthPage({ initialMode = 'login' }: { initialMode?: 'login' | 'signup' }) {
  const [isSignUp, setIsSignUp] = useState(initialMode === 'signup')
  const [isResetRequest, setIsResetRequest] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isError, setIsError] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLoading) return
    setMessage('')
    setIsError(false)
    setIsLoading(true)

    try {
      const { error } = isResetRequest
        ? await requestPasswordReset(email)
        : isSignUp
          ? await signUp(email, password, fullName)
          : await signIn(email, password)

      if (error) {
        setMessage(error.message)
        setIsError(true)
        return
      }

      setMessage(isResetRequest ? 'Check your email for a password reset link.' : isSignUp ? 'Account created. Check your email to confirm your address.' : 'Signed in successfully.')
    } catch (submitError) {
      setMessage(submitError instanceof Error ? submitError.message : 'Unable to complete the request.')
      setIsError(true)
    } finally {
      setIsLoading(false)
    }
  }

  return <main className="auth-page flex min-h-screen items-center justify-center px-4 py-10">
    <section className="auth-card w-full max-w-md rounded-2xl border p-8 shadow-xl">
      <a href="/" className="mb-8 flex items-center gap-3 text-ink no-underline"><span className="brand-mark grid h-10 w-10 place-items-center rounded-xl font-display text-xl font-extrabold text-white">N</span><div><p className="font-display text-lg font-bold">Nexora</p><p className="text-xs text-quiet">One workspace for your team.</p></div></a>
      <h1 className="font-display text-2xl font-bold">{isResetRequest ? 'Reset your password' : isSignUp ? 'Create your account' : 'Welcome back'}</h1>
      <p className="mt-2 text-sm text-quiet">{isResetRequest ? 'Enter your email and we will send you a secure reset link.' : isSignUp ? 'Create an account to bring your team’s work together.' : 'Sign in to continue to your Nexora workspace.'}</p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        {isSignUp && <label className="block text-sm font-medium">Full name<input className="form-input mt-1 w-full rounded-lg border px-3 py-2 outline-none" type="text" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required /></label>}
        <label className="block text-sm font-medium">Email<input className="form-input mt-1 w-full rounded-lg border px-3 py-2 outline-none" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        {!isResetRequest && <label className="block text-sm font-medium">Password<input className="form-input mt-1 w-full rounded-lg border px-3 py-2 outline-none" type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /></label>}
        {message && <p className="text-sm text-quiet" role={isError ? 'alert' : 'status'}>{message}</p>}
        <button className="button-primary w-full rounded-lg px-4 py-2.5 font-semibold text-white disabled:opacity-60" type="submit" disabled={isLoading}>{isLoading ? 'Please wait…' : isResetRequest ? 'Send reset link' : isSignUp ? 'Create account' : 'Sign in'}</button>
      </form>
      <div className="mt-5 flex flex-col gap-3 text-sm font-medium text-brand">
        {!isResetRequest && <button className="text-left hover:underline" type="button" onClick={() => { const next = !isSignUp; setIsSignUp(next); window.history.replaceState(null, '', next ? '/signup' : '/login'); setMessage(''); setIsError(false) }}>{isSignUp ? 'Already have an account? Sign in' : 'New to Nexora? Create an account'}</button>}
        <button className="text-left hover:underline" type="button" onClick={() => { setIsResetRequest(!isResetRequest); setIsSignUp(false); setPassword(''); setMessage(''); setIsError(false) }}>{isResetRequest ? 'Back to sign in' : 'Forgot password?'}</button>
      </div>
    </section>
  </main>
}
