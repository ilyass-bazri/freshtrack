import { useAuth } from '../features/auth/AuthContext'
import CrudPage from '../features/crud/CrudPage'
import { formatDuree, UNITE_LABELS } from '../lib/format'

export default function ProduitsPage() {
  const { isManager } = useAuth()
  return (
    <CrudPage
      title="Produits"
      intro="Chaque produit a une durée de conservation. Elle sert à calculer la date limite de chaque lot préparé."
      endpoint="/produits"
      can={{ create: isManager, edit: isManager, delete: isManager }}
      columns={[
        { key: 'nom', label: 'Produit', className: 'font-semibold' },
        { key: 'categorie', label: 'Catégorie' },
        { key: 'unite', label: 'Unité', render: (p) => UNITE_LABELS[p.unite] },
        { key: 'duree_conservation_heures', label: 'Conservation', render: (p) => formatDuree(p.duree_conservation_heures) },
        { key: 'lots_actifs', label: 'En cuisine', className: 'tabular-nums' },
        { key: 'lots_count', label: 'Lots au total', className: 'tabular-nums text-acier' },
      ]}
      fields={[
        { name: 'nom', label: 'Nom du produit', max: 100 },
        {
          name: 'categorie_id', label: 'Catégorie', type: 'select',
          optionsFrom: { endpoint: '/categories', toOption: (c) => ({ value: c.id, label: c.nom }) },
        },
        { name: 'unite', label: 'Unité', type: 'select', options: Object.entries(UNITE_LABELS).map(([value, label]) => ({ value, label })) },
        {
          name: 'duree_conservation_heures', label: 'Durée de conservation (heures)', type: 'number', min: 1, max: 8760, step: 1,
          hint: 'Exemple : 72 pour 3 jours.',
        },
      ]}
      labels={{
        nouveau: 'Nouveau produit', ajouter: 'Ajouter le produit', modifier: 'Modifier le produit',
        ajoute: 'Produit ajouté', modifie: 'Produit modifié', supprime: 'Produit supprimé',
        supprimer: 'Supprimer ce produit ?', vide: 'Aucun produit pour le moment.',
        videAide: 'Ajoutez un produit et sa durée de conservation.',
      }}
    />
  )
}
