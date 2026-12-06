import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import ConfirmDialog from '../components/ConfirmDialog'
import Icon from '../components/Icon'
import { useToast } from '../components/Toast'
import { Button, EmptyState, ErrorState, EtatBadge, LoadingRows, PageHeader } from '../components/ui'
import { useConsommer } from '../hooks/useConsommer'
import { useList } from '../hooks/useList'
import { formatDateTime, formatEcheance, formatQuantite, pluriel } from '../lib/format'

const GROUPES = [
  { etat: 'expire', titre: 'Expirés', aide: 'Plus utilisables : à jeter.' },
  { etat: 'bientot', titre: 'À utiliser vite', aide: 'Expirent dans les 6 prochaines heures : à mettre en avant pendant le service.' },
  { etat: 'frais', titre: 'Frais', aide: 'Vérifiez l’aspect et l’étiquette, puis validez.' },
]

/** One batch to review: keep it (OK), mark it used, or throw away what is left. */
function LigneControle({ lot, verifie, onVerifie, onTraite }) {
  const toast = useToast()
  const consommer = useConsommer()
  const [envoi, setEnvoi] = useState(null) // 'consomme' | 'jete' while a request runs

  async function traiter(action) {
    setEnvoi(action)
    try {
      if (action === 'consomme') {
        await consommer(lot, onTraite)
      } else {
        await api('/pertes', { method: 'POST', body: { lot_id: lot.id, quantite: lot.quantite_restante, motif: 'expire', note: 'Contrôle du matin' } })
        toast(`${lot.produit} jeté, perte déclarée`)
        onTraite()
      }
    } catch (e) {
      toast(e.message, 'erreur')
      setEnvoi(null)
    }
  }

  return (
    <li className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 ${verifie ? 'bg-frais-fond/40' : ''}`}>
      <div className="min-w-[14rem] flex-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {lot.produit} <EtatBadge etat={lot.etat} statut={lot.statut} />
        </p>
        <p className="text-[13px] text-acier">
          Reste {formatQuantite(lot.quantite_restante, lot.unite)}, limite {formatDateTime(lot.expire_le)} ({formatEcheance(lot.expire_le)})
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {verifie ? (
          <span className="inline-flex min-h-11 items-center gap-1.5 px-2 font-semibold text-frais"><Icon name="valider" className="size-4" />Vérifié</span>
        ) : lot.etat !== 'expire' && (
          <Button variant="secondaire" icon="valider" onClick={onVerifie} aria-label={`${lot.produit} : encore bon`}>Bon</Button>
        )}
        {lot.etat === 'expire' ? (
          <Button variant="danger" icon="pertes" loading={envoi === 'jete'} disabled={!!envoi} onClick={() => traiter('jete')}>Jeter le reste</Button>
        ) : (
          <>
            <Button variant="discret" loading={envoi === 'consomme'} disabled={!!envoi} onClick={() => traiter('consomme')}>Consommé</Button>
            <Link to={`/pertes?lot=${lot.id}`} className="inline-flex min-h-11 items-center rounded-md px-3 font-semibold text-froid hover:bg-froid/10">
              Perte
            </Link>
          </>
        )}
      </div>
    </li>
  )
}

/** Opening routine: every batch still in the kitchen, most urgent first, with one action each. */
export default function ControlePage() {
  const toast = useToast()
  const { data: lots, loading, error, reload } = useList('/lots?filtre=actifs&per_page=100')
  // shortcut: "Bon" ticks live in this page only (no check history table); persist them if managers need a log of controls.
  const [verifies, setVerifies] = useState(() => new Set())
  const [confirmer, setConfirmer] = useState(false)
  const [jetEnCours, setJetEnCours] = useState(false)

  const expires = lots.filter((l) => l.etat === 'expire')
  const faits = lots.filter((l) => verifies.has(l.id)).length
  const restants = lots.length - faits - expires.length

  async function jeterTout() {
    setJetEnCours(true)
    try {
      const { jetes } = await api('/lots/jeter-expires', { method: 'POST' })
      toast(jetes === 0 ? 'Aucun lot expiré à jeter' : `${pluriel(jetes, 'lot expiré jeté', 'lots expirés jetés')}, pertes déclarées`)
      reload()
    } catch (e) {
      toast(e.message, 'erreur')
    } finally {
      setJetEnCours(false)
      setConfirmer(false)
    }
  }

  return (
    <>
      <PageHeader title="Contrôle du matin" action={expires.length > 1 && (
        <Button variant="danger" icon="pertes" onClick={() => setConfirmer(true)}>Jeter les {expires.length} lots expirés</Button>
      )}>
        Passez en revue chaque lot en cuisine avant le service : ce qui est bon reste, le reste sort et la perte est déclarée.
      </PageHeader>

      {loading ? <LoadingRows rows={6} /> : error ? <ErrorState message={error} onRetry={reload} /> : lots.length === 0 ? (
        <EmptyState title="Aucun lot en cuisine.">Les lots enregistrés apparaîtront ici pour le prochain contrôle.</EmptyState>
      ) : (
        <>
          <section aria-labelledby="avancement-titre" className="mb-8 rounded-[10px] border border-trait bg-plan p-4">
            <h2 id="avancement-titre" className="sr-only">Avancement</h2>
            <p className="font-semibold" aria-live="polite">
              {restants === 0 && expires.length === 0
                ? 'Contrôle terminé : tout ce qui reste en cuisine est bon.'
                : `${pluriel(faits, 'lot vérifié', 'lots vérifiés')} sur ${lots.length}${expires.length ? `, ${expires.length} à jeter` : ''}`}
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-inox" aria-hidden="true">
              <div className="h-full rounded-full bg-froid transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${(faits / lots.length) * 100}%` }} />
            </div>
          </section>

          {GROUPES.map((g) => {
            const groupe = lots.filter((l) => l.etat === g.etat)
            if (groupe.length === 0) return null
            return (
              <section key={g.etat} aria-labelledby={`groupe-${g.etat}`} className="mb-8">
                <h2 id={`groupe-${g.etat}`} className="text-[24px] font-bold">{g.titre} <span className="text-acier">{groupe.length}</span></h2>
                <p className="mb-3 text-acier">{g.aide}</p>
                <ul className="divide-y divide-trait overflow-hidden rounded-[10px] border border-trait bg-plan">
                  {groupe.map((lot) => (
                    <LigneControle key={lot.id} lot={lot} verifie={verifies.has(lot.id)} onTraite={reload}
                      onVerifie={() => setVerifies((v) => new Set(v).add(lot.id))} />
                  ))}
                </ul>
              </section>
            )
          })}
        </>
      )}

      <ConfirmDialog open={confirmer} title={`Jeter ${expires.length} lots expirés ?`} confirmLabel="Jeter et déclarer"
        loading={jetEnCours} onConfirm={jeterTout} onCancel={() => setConfirmer(false)}>
        Le reste de chaque lot expiré est déclaré en perte (motif « Date dépassée ») et le lot passe en « Jeté ».
      </ConfirmDialog>
    </>
  )
}
