import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import Assistant from './Assistant'
import Icon from './Icon'

const NAV = [
  { to: '/', label: 'Tableau de bord', icon: 'tableau', end: true },
  { to: '/controle', label: 'Contrôle du matin', icon: 'controle' },
  { to: '/lots', label: 'Lots', icon: 'lots' },
  { to: '/pertes', label: 'Pertes', icon: 'pertes' },
  { to: '/produits', label: 'Produits', icon: 'produits' },
  { to: '/categories', label: 'Catégories', icon: 'categories' },
  { to: '/statistiques', label: 'Statistiques', icon: 'stats', manager: true },
]

function Brand() {
  return (
    <span className="flex items-center gap-2 font-display text-[24px] font-bold">
      <span className="grid size-8 place-items-center rounded-md bg-froid text-white"><Icon name="lots" className="size-[18px]" /></span>
      FreshTrack
    </span>
  )
}

export default function AppLayout() {
  const { user, isManager, logout } = useAuth()
  const [menuOuvert, setMenuOuvert] = useState(false)
  const navigate = useNavigate()

  // Keyboard shortcut: N opens "Nouveau lot" from any screen (ignored while typing or with a dialog open).
  useEffect(() => {
    function raccourci(e) {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target.closest('input, textarea, select, [contenteditable], dialog[open]')) return
      e.preventDefault()
      navigate('/lots?nouveau=1')
    }
    document.addEventListener('keydown', raccourci)
    return () => document.removeEventListener('keydown', raccourci)
  }, [navigate])

  const nav = (
    <nav aria-label="Navigation principale" className="flex flex-col gap-1">
      {NAV.filter((n) => !n.manager || isManager).map(({ to, label, icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={() => setMenuOuvert(false)}
          className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-md px-3 font-medium transition-colors duration-150 ${
            isActive ? 'bg-froid text-white' : 'text-encre hover:bg-inox'}`}>
          <Icon name={icon} />
          {label}
        </NavLink>
      ))}
    </nav>
  )

  const compte = (
    <div className="border-t border-trait pt-4">
      <p className="font-semibold">{user.name}</p>
      <p className="text-[13px] text-acier">{isManager ? 'Gérant' : 'Employé'}</p>
      <button onClick={logout} className="mt-2 flex min-h-11 items-center gap-2 font-medium text-froid hover:underline">
        <Icon name="sortie" className="size-4" /> Se déconnecter
      </button>
    </div>
  )

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden flex-col gap-8 border-r border-trait bg-plan p-5 lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <Brand />
        <div className="flex-1">{nav}</div>
        <Assistant />
        {compte}
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-trait bg-plan px-4 py-2 lg:hidden">
        <Brand />
        <button aria-label={menuOuvert ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={menuOuvert}
          onClick={() => setMenuOuvert((o) => !o)} className="grid size-11 place-items-center rounded-md hover:bg-inox">
          <Icon name={menuOuvert ? 'fermer' : 'menu'} />
        </button>
      </div>
      {menuOuvert && (
        <div className="fixed inset-x-0 top-[61px] z-20 flex flex-col gap-6 border-b border-trait bg-plan p-4 shadow-lg lg:hidden">
          {nav}
          <Assistant />
          {compte}
        </div>
      )}

      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
        <Outlet />
      </main>
    </div>
  )
}
