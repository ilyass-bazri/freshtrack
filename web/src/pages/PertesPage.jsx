import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import CrudPage from '../features/crud/CrudPage'
import { formatDateTime, formatEcheance, formatQuantite, MOTIF_LABELS } from '../lib/format'

export default function PertesPage() {
  const { isManager } = useAuth()
  const [params] = useSearchParams()
  const lot = params.get('lot')

  return (
    <CrudPage
      title="Pertes"
      intro="Ce qui a été jeté, et pourquoi. Quand tout un lot est perdu, il passe automatiquement en « Jeté »."
      endpoint="/pertes"
      can={{ create: true, edit: isManager, delete: isManager }}
      paginated
      searchLabel="Rechercher un produit"
      autoOpen={!!lot}
      initialValues={lot ? { lot_id: lot } : {}}
      columns={[
        { key: 'produit', label: 'Produit', className: 'min-w-[16ch] font-semibold', wrap: true },
        { key: 'quantite', label: 'Quantité', render: (p) => formatQuantite(p.quantite, p.unite) },
        { key: 'motif', label: 'Motif', render: (p) => MOTIF_LABELS[p.motif] },
        { key: 'note', label: 'Note', className: 'min-w-[20ch] max-w-[28ch] text-acier', wrap: true },
        { key: 'declare_le', label: 'Déclarée le', render: (p) => formatDateTime(p.declare_le) },
        { key: 'declare_par', label: 'Par', className: 'text-acier' },
      ]}
      fields={[
        {
          name: 'lot_id', label: 'Lot concerné', type: 'select', createOnly: true,
          optionsFrom: {
            endpoint: '/lots?filtre=actifs&per_page=100', // shortcut: first 100 active batches, far above one kitchen's stock
            toOption: (l) => ({ value: l.id, label: `${l.produit}, reste ${formatQuantite(l.quantite_restante, l.unite)}, ${formatEcheance(l.expire_le)}` }),
          },
          hint: 'Seuls les lots encore en cuisine sont proposés.',
        },
        { name: 'quantite', label: 'Quantité perdue', type: 'number', min: 0.01, step: 0.01 },
        { name: 'motif', label: 'Motif', type: 'select', options: Object.entries(MOTIF_LABELS).map(([value, label]) => ({ value, label })) },
        { name: 'note', label: 'Note (facultatif)', type: 'textarea', required: false, max: 255 },
      ]}
      labels={{
        nouveau: 'Déclarer une perte', ajouter: 'Déclarer la perte', modifier: 'Modifier la perte',
        ajoute: 'Perte déclarée', modifie: 'Perte modifiée', supprime: 'Perte supprimée',
        supprimer: 'Supprimer cette perte ?', vide: 'Aucune perte déclarée.',
        videAide: 'Bonne nouvelle. Déclarez une perte dès qu’un produit est jeté.',
      }}
    />
  )
}
