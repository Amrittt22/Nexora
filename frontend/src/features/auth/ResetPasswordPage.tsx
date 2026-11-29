import { useState, type FormEvent } from 'react'
import { updatePassword } from '../../services/auth.service'

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isComplete, setIsComplete] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')

    if (password !== confirmation) {
      setMessage('Passwords do not match.')
      return
    }

    setIsLoading(true)

    try {
      const { error } = await updatePassword(password)

      if (error) {
        setMessage(error.message)
        return
      }

      setIsComplete(true)
      setMessage('Password updated. You can now sign in with your new password.')
    } catch (submitError) {
      setMessage(
        submitError instanceof Error
          ? submitError.message
          : 'Unable to update your password.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="auth-page flex min-h-screen items-center justify-center px-4 py-10">
      <section className="auth-card w-full max-w-md rounded-2xl border p-8 shadow-xl">
        <h1 className="font-display text-2xl font-bold">
          Set a new password
        </h1>
        <p className="mt-2 text-sm text-quiet">
          Choose a new password for your Nexora account.
        </p>

        {!isComplete && (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <span className="text-sm font-medium text-ink">
                New password
              </span>
              <input
                className="form-input mt-1 w-full rounded-lg border px-3 py-2 outline-none"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-ink">
                Confirm new password
              </span>
              <input
                className="form-input mt-1 w-full rounded-lg border px-3 py-2 outline-none"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </label>

            {message && (
              <p className="text-sm text-quiet" role="alert">
                {message}
              </p>
            )}

            <button
              className="button-primary w-full rounded-lg px-4 py-2.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? 'Updating…' : 'Update password'}
            </button>
          </form>
        )}

        {isComplete && (
          <a
            className="mt-6 block text-center text-sm font-medium text-brand hover:underline"
            href="/"
          >
            Return to Nexora
          </a>
        )}

        {isComplete && message && (
          <p className="mt-4 text-sm text-quiet" role="status">
            {message}
          </p>
        )}
      </section>
    </main>
  )
}
