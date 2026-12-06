import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui'

export default function NotFoundPage() {
  return (
    <EmptyState title="Cette page n’existe pas.">
      <Link to="/" className="font-semibold text-froid underline">Revenir au tableau de bord</Link>
    </EmptyState>
  )
}
