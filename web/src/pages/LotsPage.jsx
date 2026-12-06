import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { useToast } from '../components/Toast'
import Icon from '../components/Icon'
import { Button, EtatBadge } from '../components/ui'
import { useAuth } from '../features/auth/AuthContext'
import CrudPage from '../features/crud/CrudPage'
import { depuisSaisie, formatDateTime, formatEcheance, formatQuantite, versSaisie } from '../lib/format'

const FILTRES = [
  { key: 'actifs', label: 'En cuisine', test: (l) => l.statut === 'actif' },
  { key: 'expire', label: 'Expirés', test: (l) => l.etat === 'expire' },
  { key: 'bientot', label: 'À utiliser vite', test: (l) => l.etat === 'bientot' },
  { key: 'frais', label: 'Frais', test: (l) => l.etat === 'frais' },
  { key: 'consomme', label: 'Consommés', test: (l) => l.statut === 'consomme' },
  { key: 'jete', label: 'Jetés', test: (l) => l.statut === 'jete' },
]

function BoutonConsomme({ lot, onDone }) {
  const toast = useToast()
  const [envoi, setEnvoi] = useState(false)
  if (lot.statut !== 'actif') return null

  async function marquer() {
    setEnvoi(true)
    try {
      await api(`/lots/${lot.id}/statut`, { method: 'PATCH', body: { statut: 'consomme' } })
      toast(`${lot.produit} marqué comme consommé`)
      onDone()
    } catch (err) {
      toast(err.message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }

  return <Button variant="discret" icon="valider" loading={envoi} onClick={marquer} className="px-3">Consommé</Button>
}

export default function LotsPage() {
  const { isManager } = useAuth()
  const [params] = useSearchParams()

  return (
    <CrudPage
      title="Lots"
      intro="Chaque préparation enregistrée. La date limite est calculée automatiquement à partir de la durée de conservation du produit."
      endpoint="/lots"
      can={{ create: true, edit: isManager, delete: isManager }}
      filters={FILTRES}
      initialFilter={FILTRES.some((f) => f.key === params.get('etat')) ? params.get('etat') : 'actifs'}
      autoOpen={params.has('nouveau')}
      rowActions={(lot, reload) => (
        <>
          <BoutonConsomme lot={lot} onDone={reload} />
          {lot.statut === 'actif' && (
            <Link to={`/lots/${lot.id}/etiquette`} aria-label={`Imprimer l’étiquette ${lot.produit}`} title="Imprimer l’étiquette"
              className="grid size-11 place-items-center rounded-md text-acier hover:bg-inox hover:text-encre">
              <Icon name="imprimer" className="size-[18px]" />
            </Link>
          )}
        </>
      )}
      columns={[
        { key: 'produit', label: 'Produit', className: 'min-w-[16ch] font-semibold', wrap: true },
        {
          key: 'quantite_restante', label: 'Reste',
          render: (l) => (
            <>
              {formatQuantite(l.quantite_restante, l.unite)}
              {l.quantite_restante !== l.quantite && <span className="block text-[13px] text-acier">sur {formatQuantite(l.quantite, l.unite)}</span>}
            </>
          ),
        },
        { key: 'prepare_le', label: 'Préparé le', render: (l) => formatDateTime(l.prepare_le) },
        {
          key: 'expire_le', label: 'Limite',
          render: (l) => (
            <>
              {formatDateTime(l.expire_le)}
              {l.statut === 'actif' && <span className="block text-[13px] text-acier">{formatEcheance(l.expire_le)}</span>}
            </>
          ),
        },
        { key: 'etat', label: 'État', render: (l) => <EtatBadge etat={l.etat} statut={l.statut} /> },
        { key: 'prepare_par', label: 'Préparé par', className: 'text-acier' },
      ]}
      fields={[
        {
          name: 'produit_id', label: 'Produit', type: 'select',
          optionsFrom: { endpoint: '/produits', toOption: (p) => ({ value: p.id, label: `${p.nom} (conservation ${p.duree_conservation_heures} h)` }) },
        },
        { name: 'quantite', label: 'Quantité', type: 'number', min: 0.01, step: 0.01, max: 9999 },
        {
          name: 'prepare_le', label: 'Préparé le', type: 'datetime-local',
          defaultValue: () => versSaisie(), fromRow: (l) => versSaisie(l.prepare_le), toApi: depuisSaisie,
          hint: 'Par défaut : maintenant.',
        },
      ]}
      labels={{
        nouveau: 'Nouveau lot', ajouter: 'Enregistrer le lot', modifier: 'Modifier le lot',
        ajoute: 'Lot enregistré', modifie: 'Lot modifié', supprime: 'Lot supprimé',
        supprimer: 'Supprimer ce lot ?', vide: 'Aucun lot dans cette vue.',
        videAide: 'Enregistrez une préparation avec « Nouveau lot ».',
      }}
    />
  )
}
