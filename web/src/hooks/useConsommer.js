import { useCallback } from 'react'
import { api } from '../api/client'
import { useToast } from '../components/Toast'

/** Marks a batch as used, with an "Annuler" toast that puts it back in the kitchen. Throws if the first request fails. */
export function useConsommer() {
  const toast = useToast()
  return useCallback(async (lot, onDone) => {
    const statut = (valeur) => api(`/lots/${lot.id}/statut`, { method: 'PATCH', body: { statut: valeur } })
    await statut('consomme')
    toast(`${lot.produit} marqué comme consommé`, 'succes', {
      label: 'Annuler',
      onClick: () => statut('actif')
        .then(() => { toast(`${lot.produit} remis en cuisine`); onDone() })
        .catch((e) => toast(e.message, 'erreur')),
    })
    onDone()
  }, [toast])
}
