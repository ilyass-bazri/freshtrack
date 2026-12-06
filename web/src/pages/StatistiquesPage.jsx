import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'
import Icon from '../components/Icon'
import { Button, EmptyState, ErrorState, LoadingRows, PageHeader } from '../components/ui'
import { MOTIF_LABELS, formatQuantite, pluriel } from '../lib/format'

const PERIODES = [7, 30, 90]
const SEUIL = 20 // same threshold as StatistiqueController::SEUIL_GASPILLAGE
const pourcent = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const jourCourt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const jourLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const versDate = (iso) => new Date(`${iso}T12:00:00`) // date-only string, read as local noon

/** The one hero figure: share of finished batches that ended in the bin. */
function Resume({ indicateurs: i, precedente: p, jours }) {
  const ecart = Math.round((i.taux_lots_jetes - p.taux_lots_jetes) * 10) / 10
  return (
    <section aria-labelledby="resume-titre" className="mb-10 rounded-[10px] border border-trait bg-plan p-6">
      <h2 id="resume-titre" className="sr-only">Résumé</h2>
      <p className="font-display text-[56px] leading-none font-bold">{pourcent.format(i.taux_lots_jetes)} %</p>
      <p className="mt-2 text-[18px] font-medium">des lots terminés ont fini à la poubelle sur les {jours} derniers jours</p>
      <p className="mt-3 text-acier">
        {i.lots_jetes} lots jetés sur {i.lots_termines} terminés, {i.lots_prepares} lots préparés, {i.pertes_declarees} pertes déclarées.
      </p>
      {p.lots_termines > 0 && (
        <p className="mt-1 text-acier">
          {ecart === 0 ? 'Stable' : `${ecart < 0 ? 'En baisse' : 'En hausse'} de ${pluriel(Math.abs(ecart), 'point')}`} par rapport
          aux {jours} jours précédents ({pourcent.format(p.taux_lots_jetes)} %).
        </p>
      )}
    </section>
  )
}

/** Columns, one per day; hover or keyboard focus shows the exact day and count. */
function PertesParJour({ jours }) {
  const [actif, setActif] = useState(null)
  // Even maximum so the middle gridline sits exactly at max / 2.
  const max = Math.max(2, Math.ceil(Math.max(...jours.map((j) => j.nombre)) / 2) * 2)
  const graduations = [0, max / 2, max]
  const pointe = actif ?? jours.reduce((a, b) => (b.nombre > a.nombre ? b : a), jours[0])
  const etiquetteTous = Math.ceil(jours.length / 6) // about six date labels along the axis

  return (
    <section aria-labelledby="jour-titre" className="mb-10">
      <h2 id="jour-titre" className="text-[24px] font-bold">Pertes déclarées par jour</h2>
      <p className="mb-4 text-acier" aria-live="polite">
        {actif ? <>Le {jourLong.format(versDate(actif.date))} : <strong className="text-encre">{pluriel(actif.nombre, 'perte')}</strong></>
          : <>Jour le plus chargé : {jourLong.format(versDate(pointe.date))}, <strong className="text-encre">{pluriel(pointe.nombre, 'perte')}</strong></>}
      </p>
      <div className="rounded-[10px] border border-trait bg-plan p-4">
        <div className="flex h-48 gap-2">
          <div className="flex flex-col-reverse justify-between pb-6 text-right text-[13px] text-acier tabular-nums" aria-hidden="true">
            {graduations.map((g) => <span key={g} className="-my-2">{g}</span>)}
          </div>
          <div className="relative flex min-w-0 flex-1 flex-col">
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between" aria-hidden="true">
              {graduations.map((g) => <div key={g} className="border-t border-trait" />)}
            </div>
            <ol className="relative flex flex-1 items-end gap-[2px]" onMouseLeave={() => setActif(null)}>
              {jours.map((j, i) => (
                <li key={j.date} className="relative flex h-full min-w-0 flex-1 flex-col justify-end">
                  <button type="button" className="group flex h-full w-full items-end justify-center focus:outline-none"
                    onMouseEnter={() => setActif(j)} onFocus={() => setActif(j)} onBlur={() => setActif(null)}
                    aria-label={`${jourLong.format(versDate(j.date))} : ${pluriel(j.nombre, 'perte')}`}>
                    <span className={`block w-full max-w-6 rounded-t-[4px] transition-colors duration-150 ${
                      actif?.date === j.date ? 'bg-froid-fonce' : 'bg-froid group-focus-visible:bg-froid-fonce'}`}
                      style={{ height: `${(j.nombre / max) * 100}%` }} />
                  </button>
                  <span className="mt-1 block h-5" aria-hidden="true">
                    {i % etiquetteTous === 0 && (
                      <span className={`absolute ${i > jours.length * 0.8 ? 'right-0' : 'left-0'} text-[11px] whitespace-nowrap text-acier`}>{jourCourt.format(versDate(j.date))}</span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Horizontal bars sorted by count, value printed at the bar's tip. */
function PertesParMotif({ motifs }) {
  const max = Math.max(1, ...motifs.map((m) => m.nombre))
  return (
    <section aria-labelledby="motif-titre" className="mb-10">
      <h2 id="motif-titre" className="text-[24px] font-bold">Pourquoi on jette</h2>
      <p className="mb-4 text-acier">Nombre de pertes par motif sur la période.</p>
      <ul className="flex max-w-2xl flex-col gap-3 rounded-[10px] border border-trait bg-plan p-4">
        {motifs.map((m) => (
          <li key={m.motif} className="grid grid-cols-[11rem_minmax(0,1fr)] items-center gap-3">
            <span className="font-medium">{MOTIF_LABELS[m.motif]}</span>
            <span className="flex items-center gap-2">
              <span className="block h-5 rounded-r-[4px] bg-froid" style={{ width: `${(m.nombre / max) * 85}%` }} />
              <span className="tabular-nums">{m.nombre}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Per-product waste rate (bar + 20 % threshold line) and the average quantity actually used per day. */
/** Per-product table as a CSV file for Excel (semicolons and decimal commas, as French Excel expects). */
function exporterCsv(produits, jours) {
  const nombre = (n) => String(n).replace('.', ',')
  const lignes = [
    ['Produit', 'Unité', 'Préparé', 'Perdu', 'Taux de perte (%)', 'Utilisé par jour', 'Conseil'],
    ...produits.map((p) => [p.produit, p.unite, nombre(p.prepare), nombre(p.perdu), nombre(p.taux_perte), nombre(p.consomme_par_jour),
      p.conseil === 'reduire' ? 'Préparer moins, plus souvent' : '']),
  ]
  const csv = lignes.map((l) => l.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(';')).join('\r\n')
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })) // BOM: Excel reads accents correctly
  lien.download = `freshtrack-gaspillage-${jours}-jours.csv`
  lien.click()
  URL.revokeObjectURL(lien.href)
}

function Produits({ produits, jours }) {
  const max = Math.max(SEUIL * 2, ...produits.map((p) => p.taux_perte))
  return (
    <section aria-labelledby="produits-titre">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="produits-titre" className="text-[24px] font-bold">Gaspillage et quantité à préparer</h2>
        <Button variant="secondaire" onClick={() => exporterCsv(produits, jours)}>Exporter en CSV</Button>
      </div>
      <p className="mb-4 max-w-[70ch] text-acier">
        Part de ce qui a été préparé puis perdu, et quantité réellement utilisée par jour en moyenne. Au-dessus
        de {SEUIL} % (trait vertical), mieux vaut préparer moins à la fois et plus souvent.
      </p>
      <div className="overflow-x-auto rounded-[10px] border border-trait bg-plan">
        <table className="w-full min-w-[720px] text-left">
          <thead className="border-b border-trait text-[13px] text-acier">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Produit</th>
              <th scope="col" className="w-[38%] px-4 py-3 font-semibold">Perdu / préparé</th>
              <th scope="col" className="px-4 py-3 font-semibold">Utilisé par jour</th>
              <th scope="col" className="px-4 py-3 font-semibold">Conseil</th>
            </tr>
          </thead>
          <tbody>
            {produits.map((p) => (
              <tr key={p.produit} className="border-b border-trait/70 last:border-0">
                <th scope="row" className="px-4 py-3 font-semibold">{p.produit}</th>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-4 flex-1" aria-hidden="true">
                      <span className="absolute inset-y-0 left-0 rounded-r-[4px] bg-froid" style={{ width: `${(p.taux_perte / max) * 100}%` }} />
                      <span className="absolute -inset-y-1 w-px bg-encre" style={{ left: `${(SEUIL / max) * 100}%` }} />
                    </div>
                    <span className="w-14 text-right font-semibold tabular-nums">{pourcent.format(p.taux_perte)} %</span>
                  </div>
                  <span className="text-[13px] text-acier">{formatQuantite(p.perdu, p.unite)} sur {formatQuantite(p.prepare, p.unite)}</span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums">≈ {formatQuantite(p.consomme_par_jour, p.unite)}</td>
                <td className="px-4 py-3">
                  {p.conseil === 'reduire' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-bientot-fond px-2.5 py-1 text-[13px] font-semibold text-bientot">
                      <Icon name="alerte" className="size-4" />Préparer moins, plus souvent
                    </span>
                  ) : <span className="text-acier">Rien à signaler</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function StatistiquesPage() {
  const [jours, setJours] = useState(30)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  // State is only set once the request settles, never synchronously inside the effect.
  const charger = useCallback(() => {
    api(`/statistiques?jours=${jours}`)
      .then((d) => { setError(null); setData(d) })
      .catch((e) => setError(e.message))
  }, [jours])

  useEffect(() => {
    charger()
  }, [charger])

  const chargement = !data || data.periode.jours !== jours

  return (
    <>
      <PageHeader title="Statistiques" action={
        <div role="group" aria-label="Période" className="flex gap-2">
          {PERIODES.map((p) => (
            <button key={p} type="button" aria-pressed={jours === p} onClick={() => setJours(p)}
              className={`min-h-11 rounded-full border px-4 font-medium transition-colors duration-150 ${
                jours === p ? 'border-froid bg-froid text-white' : 'border-trait bg-plan hover:border-acier'}`}>
              {p} jours
            </button>
          ))}
        </div>
      }>
        Ce que la cuisine prépare, utilise et jette : pour décider quoi préparer en moins.
      </PageHeader>

      {error ? <ErrorState message={error} onRetry={charger} /> : chargement ? <LoadingRows rows={6} /> : data.indicateurs.lots_prepares === 0 ? (
        <EmptyState title="Aucun lot préparé sur cette période.">Les statistiques apparaîtront après quelques jours d’utilisation.</EmptyState>
      ) : (
        <>
          <Resume indicateurs={data.indicateurs} precedente={data.periode_precedente} jours={jours} />
          <PertesParJour jours={data.pertes_par_jour} />
          <PertesParMotif motifs={data.pertes_par_motif} />
          <Produits produits={data.produits} jours={jours} />
        </>
      )}
    </>
  )
}
