import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { Button, ErrorState, Field } from '../components/ui'

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function connecter(e) {
    e.preventDefault()
    setEnvoi(true)
    setErreur(null)
    try {
      await login(form.email, form.password)
      navigate(location.state?.from ?? '/', { replace: true })
    } catch (err) {
      setErreur(err.errors?.email?.[0] ?? err.message)
    } finally {
      setEnvoi(false)
    }
  }

  const changer = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-[44px] font-bold">FreshTrack</h1>
        <p className="mt-1 mb-8 text-acier">Suivi des dates de conservation en cuisine.</p>

        <form onSubmit={connecter} className="flex flex-col gap-4 rounded-[10px] border border-trait bg-plan p-6">
          {erreur && <ErrorState message={erreur} />}
          <Field label="Email" name="email" type="email" autoComplete="username" required value={form.email} onChange={changer} />
          <Field label="Mot de passe" name="password" type="password" autoComplete="current-password" required value={form.password} onChange={changer} />
          <Button type="submit" loading={envoi}>Se connecter</Button>
        </form>
      </div>
    </main>
  )
}
