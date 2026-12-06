import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { api } from '../../api/client'
import { ToastProvider } from '../../components/Toast'
import CrudPage from './CrudPage'

vi.mock('../../api/client', () => ({ api: vi.fn() }))

const page = (current_page, last_page, nom) => ({
  data: [{ id: current_page, produit: nom }],
  meta: { current_page, last_page, total: 25 },
  compteurs: { actifs: 25, jete: 3 },
})

beforeEach(() => {
  api.mockReset()
  api.mockImplementation(async (path) => (path.includes('page=2') ? page(2, 2, 'Sauce tomate') : page(1, 2, 'Poulet cuit')))
})

const afficher = () => render(
  <ToastProvider>
    <CrudPage title="Lots" endpoint="/lots" paginated searchLabel="Rechercher un produit"
      filters={[{ key: 'actifs', label: 'En cuisine' }, { key: 'jete', label: 'Jetés' }]}
      columns={[{ key: 'produit', label: 'Produit' }]} fields={[]} can={{}} labels={{ vide: 'Aucun lot.' }} />
  </ToastProvider>,
)

it('sends filter, search and page to the server and shows its counts', async () => {
  afficher()

  expect(await screen.findByText('Poulet cuit')).toBeTruthy()
  expect(api).toHaveBeenLastCalledWith('/lots?filtre=actifs&page=1')
  expect(screen.getByRole('button', { name: 'Jetés 3' })).toBeTruthy()
  expect(screen.getByText('Page 1 sur 2 (25 résultats)')).toBeTruthy()

  await userEvent.click(screen.getByRole('button', { name: 'Suivant' }))
  expect(await screen.findByText('Sauce tomate')).toBeTruthy()

  await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher un produit' }), 'poul')
  await waitFor(() => expect(api).toHaveBeenLastCalledWith('/lots?filtre=actifs&q=poul&page=1')) // back to page 1

  await userEvent.click(screen.getByRole('button', { name: 'Jetés 3' }))
  await waitFor(() => expect(api).toHaveBeenLastCalledWith('/lots?filtre=jete&q=poul&page=1'))
})
