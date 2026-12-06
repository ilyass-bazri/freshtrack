import { Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import RequireAuth from './components/RequireAuth'
import CategoriesPage from './pages/CategoriesPage'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import LotsPage from './pages/LotsPage'
import NotFoundPage from './pages/NotFoundPage'
import PertesPage from './pages/PertesPage'
import ProduitsPage from './pages/ProduitsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<LoginPage />} />
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<DashboardPage />} />
        <Route path="lots" element={<LotsPage />} />
        <Route path="pertes" element={<PertesPage />} />
        <Route path="produits" element={<ProduitsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
