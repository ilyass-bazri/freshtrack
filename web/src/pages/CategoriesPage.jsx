import { useAuth } from '../features/auth/AuthContext'
import CrudPage from '../features/crud/CrudPage'

export default function CategoriesPage() {
  const { isManager } = useAuth()
  return (
    <CrudPage
      title="Catégories"
      intro="Les familles de produits de la cuisine. Une catégorie qui contient encore des produits ne peut pas être supprimée."
      endpoint="/categories"
      can={{ create: isManager, edit: isManager, delete: isManager }}
      columns={[
        { key: 'nom', label: 'Nom', className: 'font-semibold' },
        { key: 'produits_count', label: 'Produits' },
      ]}
      fields={[{ name: 'nom', label: 'Nom de la catégorie', max: 100 }]}
      labels={{
        nouveau: 'Nouvelle catégorie', ajouter: 'Ajouter la catégorie', modifier: 'Modifier la catégorie',
        ajoute: 'Catégorie ajoutée', modifie: 'Catégorie modifiée', supprime: 'Catégorie supprimée',
        supprimer: 'Supprimer cette catégorie ?', vide: 'Aucune catégorie pour le moment.',
        videAide: 'Commencez par créer une catégorie, par exemple « Sauces ».',
      }}
    />
  )
}
