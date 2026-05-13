import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState(null)
  const [loading, setLoading]   = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) {
      setError(authError.message)
      setLoading(false)
    } else {
      navigate('/home')
    }
  }

  return (
    <div className="min-h-screen bg-lux-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Brand header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-lux-yellow mb-4">
            <span className="font-headline text-3xl text-lux-bg leading-none">LC</span>
          </div>
          <h1 className="font-headline text-5xl text-white tracking-widest uppercase leading-none">
            Lux Connect
          </h1>
          <p className="text-gray-500 mt-2 text-sm font-body">
            Lux Digital Church &mdash; Internal Portal
          </p>
        </div>

        {/* Card */}
        <div className="bg-lux-surface border border-lux-border rounded-2xl p-8 shadow-2xl">
          <h2 className="font-headline text-2xl text-white uppercase tracking-wider mb-6">
            Sign In
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-gray-400 text-xs font-body font-semibold uppercase tracking-wider mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="you@church.com"
                className="w-full bg-lux-bg border border-lux-border rounded-lg px-4 py-3 text-white text-sm font-body outline-none transition-colors placeholder-gray-600 focus:border-lux-yellow"
              />
            </div>

            <div>
              <label className="block text-gray-400 text-xs font-body font-semibold uppercase tracking-wider mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full bg-lux-bg border border-lux-border rounded-lg px-4 py-3 text-white text-sm font-body outline-none transition-colors focus:border-lux-yellow"
              />
            </div>

            {error && (
              <div className="bg-red-950/40 border border-red-700/50 rounded-lg px-4 py-3">
                <p className="text-red-400 text-sm font-body">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-lux-yellow hover:bg-yellow-400 active:bg-yellow-500 text-lux-bg font-headline text-xl uppercase tracking-widest py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="text-gray-600 text-xs text-center mt-6 font-body">
            No account? Contact your admin for access.
          </p>
        </div>
      </div>
    </div>
  )
}
