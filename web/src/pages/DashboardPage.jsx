import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import Icon from '../components/Icon'
import { useToast } from '../components/Toast'
import { useConsommer } from '../hooks/useConsommer'
import { Button, EmptyState, ErrorState, LoadingRows, PageHeader } from '../components/ui'
import { formatDateTime, formatEcheance, formatQuantite, pluriel } from '../lib/format'

const ETATS = [
  { key: 'expire', label: 'expirés', barre: 'bg-expire', texte: 'text-expire' },
  { key: 'bientot', label: 'à utiliser vite', barre: 'bg-bientot', texte: 'text-bientot' },
  { key: 'frais', label: 'frais', barre: 'bg-frais', texte: 'text-frais' },
]

const ETIQUETTE = {
  expire: { bande: 'bg-expire', texte: 'text-expire', fond: 'bg-expire-fond', nom: 'Expiré' },
  bientot: { bande: 'bg-bientot', texte: 'text-bientot', fond: 'bg-bientot-fond', nom: 'À utiliser vite' },
  frais: { bande: 'bg-frais', texte: 'text-frais', fond: 'bg-frais-fond', nom: 'Frais' },
}

/** One summary bar: segment widths are the counts of active batches per state. */
function BarreEtats({ compteurs }) {
  const total = ETATS.reduce((s, e) => s + compteurs[e.key], 0)
  if (total === 0) return <EmptyState title="Aucun lot en cuisine.">Les lots enregistrés apparaîtront ici.</EmptyState>
  return (
    <section aria-labelledby="etat-titre" className="mb-10">
      <h2 id="etat-titre" className="sr-only">État des lots en cuisine</h2>
      <div className="flex h-4 overflow-hidden rounded-full bg-plan" aria-hidden="true">
        {ETATS.map((e) => compteurs[e.key] > 0 && <div key={e.key} className={e.barre} style={{ flexGrow: compteurs[e.key] }} />)}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
        {ETATS.map((e) => (
          <li key={e.key}>
            <Link to={`/lots?etat=${e.key}`} className="group inline-flex min-h-11 items-baseline gap-1.5">
              <span className={`font-display text-[32px] font-bold ${e.texte}`}>{compteurs[e.key]}</span>
              <span className="font-medium group-hover:underline">{e.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The prep label: the one bold element of the interface (see output/DESIGN.md). */
function Etiquette({ lot, onConsomme }) {
  const style = ETIQUETTE[lot.etat]
  return (
    <article className="etiquette relative flex overflow-hidden bg-plan pr-8 shadow-[0_1px_2px_rgb(23_37_46/0.12)]">
      <div className={`w-2 shrink-0 ${style.bande}`} aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-4">
        <p className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-[13px] font-semibold ${style.fond} ${style.texte}`}>
          <span className="size-2 rounded-full bg-current" aria-hidden="true" />{style.nom}
        </p>
        <h3 className="truncate text-[24px] font-bold">{lot.produit}</h3>
        <p className={`font-display text-[32px] leading-none font-bold ${style.texte}`}>{formatEcheance(lot.expire_le)}</p>
        <p className="text-[13px] text-acier">
          Limite {formatDateTime(lot.expire_le)}, reste {formatQuantite(lot.quantite_restante, lot.unite)}
          {lot.prepare_par && `, préparé par ${lot.prepare_par}`}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {lot.etat !== 'expire' && <Button variant="secondaire" icon="valider" onClick={() => onConsomme(lot)}>Consommé</Button>}
          <Link to={`/pertes?lot=${lot.id}`}
            className={`inline-flex min-h-11 items-center rounded-md px-4 font-semibold ${lot.etat === 'expire' ? 'bg-expire text-white hover:brightness-95' : 'text-froid hover:bg-froid/10'}`}>
            {lot.etat === 'expire' ? 'Jeter et déclarer la perte' : 'Déclarer une perte'}
          </Link>
        </div>
      </div>
    </article>
  )
}

/** Keycap for the N shortcut, the small signature of "log a batch from anywhere". */
function Touche({ children }) {
  return <kbd aria-hidden="true" className="rounded border border-white/40 px-1.5 font-sans text-[12px] leading-5 font-medium">{children}</kbd>
}

export default function DashboardPage() {
  const toast = useToast()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  // State is only set once the request settles, never synchronously inside the effect.
  const charger = useCallback(() => {
    api('/dashboard')
      .then((d) => { setError(null); setData(d) })
      .catch((e) => setError(e.message))
  }, [])

  // The dashboard stays open on the kitchen PC: refresh every minute so states and countdowns stay true.
  useEffect(() => {
    charger()
    const t = setInterval(charger, 60_000)
    return () => clearInterval(t)
  }, [charger])

  const marquerConsomme = useConsommer()

  async function consommer(lot) {
    try {
      await marquerConsomme(lot, charger)
    } catch (e) {
      toast(e.message, 'erreur')
    }
  }

  const [aujourdhui] = useState(() => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()))

  return (
    <>
      <PageHeader title="Tableau de bord" action={<Link to="/lots?nouveau=1" aria-keyshortcuts="n" title="Raccourci clavier : N"
        className="inline-flex min-h-11 items-center gap-2 rounded-md bg-froid px-4 font-semibold text-white hover:bg-froid-fonce">Nouveau lot<Touche>N</Touche></Link>}>
        <span className="block first-letter:uppercase">{aujourdhui}</span>
      </PageHeader>

      {error ? <ErrorState message={error} onRetry={charger} /> : !data ? <LoadingRows rows={4} /> : (
        <>
          {data.compteurs.expire > 0 && (
            <p role="alert" className="mb-6 flex flex-wrap items-center gap-3 rounded-[10px] border border-expire/30 bg-expire-fond px-4 py-3 font-medium text-expire">
              <Icon name="alerte" />
              <span className="flex-1">{pluriel(data.compteurs.expire, 'lot expiré', 'lots expirés')} encore en cuisine</span>
              <Link to="/controle" className="inline-flex min-h-11 items-center rounded-md bg-expire px-4 font-semibold text-white hover:brightness-95">
                Faire le contrôle
              </Link>
            </p>
          )}
          <BarreEtats compteurs={data.compteurs} />

          <section aria-labelledby="surveiller-titre" className="mb-12">
            <h2 id="surveiller-titre" className="mb-1 text-[24px] font-bold">À utiliser ou à jeter</h2>
            <p className="mb-4 text-acier">Lots expirés ou qui expirent dans les 24 prochaines heures, les plus urgents d’abord.</p>
            {data.a_surveiller.length === 0 ? (
              <EmptyState title="Rien à surveiller dans les 24 prochaines heures." />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.a_surveiller.map((lot) => <Etiquette key={lot.id} lot={lot} onConsomme={consommer} />)}
              </div>
            )}
          </section>

          <section aria-labelledby="pertes-titre">
            <h2 id="pertes-titre" className="mb-1 text-[24px] font-bold">Pertes des 30 derniers jours</h2>
            <p className="mb-4 text-acier">Quantités jetées par produit, des plus importantes aux plus faibles.</p>
            {data.pertes_30_jours.length === 0 ? (
              <EmptyState title="Aucune perte ces 30 derniers jours." />
            ) : (
              <ol className="max-w-xl divide-y divide-trait rounded-[10px] border border-trait bg-plan">
                {data.pertes_30_jours.map((p) => (
                  <li key={p.produit} className="flex items-baseline justify-between gap-4 px-4 py-3">
                    <span className="font-medium">{p.produit}</span>
                    <span className="font-display text-[18px] font-semibold">{formatQuantite(p.quantite, p.unite)}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </>
  )
}
