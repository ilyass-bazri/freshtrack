const date = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const heure = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })
const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const UNITES = { kg: 'kg', litre: 'L', piece: 'pièce', bac: 'bac' }

export const UNITE_LABELS = { kg: 'Kilogramme (kg)', litre: 'Litre (L)', piece: 'Pièce', bac: 'Bac' }
export const MOTIF_LABELS = { expire: 'Date dépassée', contamine: 'Contaminé', erreur: 'Erreur de manipulation', autre: 'Autre' }
export const ETAT_LABELS = { frais: 'Frais', bientot: 'À utiliser vite', expire: 'Expiré' }
export const STATUT_LABELS = { actif: 'Actif', consomme: 'Consommé', jete: 'Jeté' }

/** "6 déc. à 11:49" */
export const formatDateTime = (iso) => `${date.format(new Date(iso))} à ${heure.format(new Date(iso))}`
// French plural: under 2 stays singular ("1,5 bac", "0 lot", "2 lots").
export const pluriel = (n, mot, motPluriel = `${mot}s`) => `${number.format(n)} ${Math.abs(n) >= 2 ? motPluriel : mot}`
export const formatQuantite = (n, unite) => (unite === 'piece' || unite === 'bac' ? pluriel(n, UNITES[unite]) : `${number.format(n)} ${UNITES[unite] ?? unite}`)

export function formatDuree(heures) {
  return heures % 24 === 0 && heures >= 48 ? `${heures / 24} jours` : `${heures} h`
}

/** "dans 3 h", "expiré depuis 45 min", "dans 2 jours". */
export function formatEcheance(iso, maintenant = Date.now()) {
  const minutes = Math.round((new Date(iso).getTime() - maintenant) / 60000)
  const abs = Math.abs(minutes)
  const duree = abs < 60 ? `${abs} min` : abs < 48 * 60 ? `${Math.round(abs / 60)} h` : `${Math.round(abs / 1440)} jours`
  return minutes < 0 ? `expiré depuis ${duree}` : `dans ${duree}`
}

/** ISO date -> value for <input type="datetime-local"> in the browser's time zone. */
export function versSaisie(iso) {
  const d = iso ? new Date(iso) : new Date()
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

/** <input type="datetime-local"> value -> ISO (UTC) for the API. */
export const depuisSaisie = (valeur) => new Date(valeur).toISOString()
