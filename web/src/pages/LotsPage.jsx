import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useToast } from '../components/Toast'
import Icon from '../components/Icon'
import { Button, EtatBadge, IconButton } from '../components/ui'
import { useAuth } from '../features/auth/AuthContext'
import CrudPage from '../features/crud/CrudPage'
import { useConsommer } from '../hooks/useConsommer'
import { depuisSaisie, formatDateTime, formatEcheance, formatQuantite, versSaisie } from '../lib/format'

const FILTRES = [
  { key: 'actifs', label: 'En cuisine' },
  { key: 'expire', label: 'Expirés' },
  { key: 'bientot', label: 'À utiliser vite' },
  { key: 'frais', label: 'Frais' },
  { key: 'consomme', label: 'Consommés' },
  { key: 'jete', label: 'Jetés' },
]

function BoutonConsomme({ lot, onDone }) {
  const toast = useToast()
  const consommer = useConsommer()
  const [envoi, setEnvoi] = useState(false)
  if (lot.statut !== 'actif') return null

  async function marquer() {
    setEnvoi(true)
    try {
      await consommer(lot, onDone)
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
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <CrudPage
      key={location.key} // the N shortcut navigates here again: remount so the new-batch panel opens
      title="Lots"
      intro="Chaque préparation enregistrée. La date limite est calculée automatiquement à partir de la durée de conservation du produit."
      endpoint="/lots"
      can={{ create: true, edit: isManager, delete: isManager }}
      paginated
      searchLabel="Rechercher un produit"
      filters={FILTRES}
      initialFilter={FILTRES.some((f) => f.key === params.get('etat')) ? params.get('etat') : 'actifs'}
      autoOpen={params.has('nouveau')}
      createdAction={(lot) => ({ label: 'Imprimer l’étiquette', onClick: () => navigate(`/lots/${lot.id}/etiquette`) })}
      rowActions={(lot, reload, nouveau) => (
        <>
          <BoutonConsomme lot={lot} onDone={reload} />
          <IconButton icon="refaire" label={`Refaire un lot de ${lot.produit}`}
            onClick={() => nouveau({ produit_id: lot.produit_id, quantite: lot.quantite })} />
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
        {
          key: 'prepare_le', label: 'Préparé le',
          render: (l) => (
            <>
              {formatDateTime(l.prepare_le)}
              {l.prepare_par && <span className="block text-[13px] text-acier">par {l.prepare_par}</span>}
            </>
          ),
        },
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
