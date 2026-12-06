import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import Icon from '../components/Icon'
import { Button, ErrorState, LoadingRows } from '../components/ui'
import { formatQuantite } from '../lib/format'

const jour = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
const heure = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })

// Label-roll page size; everything except the label is print:hidden, so exactly one page comes out.
const IMPRESSION = "@page { size: 100mm 62mm; margin: 0; }"

/** Printable prep label: replaces the hand-written sticker on each container. */
function Etiquette({ lot, copie }) {
  const limite = new Date(lot.expire_le)
  const prepare = new Date(lot.prepare_le)
  return (
    <article id={copie ? undefined : 'etiquette'} aria-label={copie ? undefined : `Étiquette du lot ${lot.produit}`} aria-hidden={copie || undefined}
      className={`${copie ? 'hidden print:flex print:break-before-page' : 'flex'} aspect-[100/62] w-full max-w-[500px] flex-col justify-between rounded-md border-2 border-encre bg-white p-[5%] text-black shadow-lg print:h-[62mm] print:w-[100mm] print:max-w-none print:rounded-none print:border-0 print:shadow-none`}>
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-display text-[clamp(22px,6vw,34px)] leading-none font-bold">{lot.produit}</h1>
        <span className="shrink-0 text-[13px]">Lot n° {lot.id}</span>
      </div>
      <div className="border-y-2 border-black py-2">
        <p className="text-[13px] font-semibold">À utiliser avant</p>
        <p className="font-display text-[clamp(26px,7.5vw,44px)] leading-none font-bold">
          {jour.format(limite)} · {heure.format(limite)}
        </p>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-[13px]">
        <div><dt>Préparé le</dt><dd className="font-semibold">{jour.format(prepare)} {heure.format(prepare)}</dd></div>
        <div><dt>Quantité</dt><dd className="font-semibold">{formatQuantite(lot.quantite, lot.unite)}</dd></div>
        <div><dt>Par</dt><dd className="truncate font-semibold">{lot.prepare_par ?? '—'}</dd></div>
      </dl>
    </article>
  )
}

export default function EtiquettePage() {
  const { id } = useParams()
  const [lot, setLot] = useState(null)
  const [error, setError] = useState(null)
  const [copies, setCopies] = useState(1) // one label per container when a batch is split

  useEffect(() => {
    api(`/lots/${id}`).then((r) => setLot(r.data)).catch((e) => setError(e.message))
  }, [id])

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 p-6 print:block print:min-h-0 print:max-w-none print:p-0">
      <style>{IMPRESSION}</style>
      <Link to="/lots" className="inline-flex w-fit min-h-11 items-center gap-2 font-semibold text-froid hover:underline print:hidden">
        ← Retour aux lots
      </Link>
      {error ? <ErrorState message={error} /> : !lot ? <LoadingRows rows={3} /> : (
        <>
          <div className="print:hidden">
            <h2 className="text-[32px] font-bold">Étiquette du lot</h2>
            <p className="text-acier">Format 100 × 62 mm, pour une imprimante d’étiquettes ou une feuille A4 découpée.</p>
          </div>
          {lot.statut !== 'actif' && (
            <p role="status" className="flex items-center gap-2 rounded-md bg-bientot-fond px-4 py-3 font-medium text-bientot print:hidden">
              <Icon name="alerte" />Ce lot n’est plus en cuisine : l’étiquette sert seulement de trace.
            </p>
          )}
          <Etiquette lot={lot} />
          {Array.from({ length: copies - 1 }, (_, i) => <Etiquette key={i} lot={lot} copie />)}
          <div className="flex flex-wrap items-end gap-3 print:hidden">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="copies" className="font-semibold">Nombre d’étiquettes</label>
              <input id="copies" type="number" min={1} max={10} value={copies}
                onChange={(e) => setCopies(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
                className="min-h-11 w-24 rounded-md border border-trait bg-plan px-3 focus:border-froid focus:outline-none focus:ring-2 focus:ring-froid/30" />
            </div>
            <Button icon="imprimer" onClick={() => window.print()}>{copies > 1 ? `Imprimer les ${copies} étiquettes` : 'Imprimer l’étiquette'}</Button>
          </div>
        </>
      )}
    </main>
  )
}
