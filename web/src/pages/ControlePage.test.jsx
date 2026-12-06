import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import { ToastProvider } from '../components/Toast'
import ControlePage from './ControlePage'

vi.mock('../api/client', () => ({ api: vi.fn() }))

const lot = (id, produit, etat) => ({
  id, produit, etat, statut: 'actif', unite: 'kg', quantite: 2, quantite_restante: 2,
  prepare_le: '2026-12-06T08:00:00Z', expire_le: '2026-12-06T20:00:00Z',
})
const LOTS = [lot(1, 'Steak haché', 'expire'), lot(2, 'Salade de fruits', 'expire'), lot(3, 'Poulet cuit', 'bientot'), lot(4, 'Mozzarella râpée', 'frais')]

beforeEach(() => {
  api.mockReset()
  api.mockImplementation(async (path) => (path === '/lots/jeter-expires' ? { jetes: 2 } : { data: LOTS }))
})

const afficher = () => render(<MemoryRouter><ToastProvider><ControlePage /></ToastProvider></MemoryRouter>)

it('groups active batches by state and counts what is left to check', async () => {
  afficher()

  expect(await screen.findByRole('heading', { name: /Expirés/ })).toBeTruthy()
  expect(screen.getByRole('heading', { name: /À utiliser vite/ })).toBeTruthy()
  expect(screen.getByRole('heading', { name: /Frais/ })).toBeTruthy()
  expect(screen.getByText('0 lot(s) vérifié(s) sur 4, 2 à jeter.')).toBeTruthy()
  expect(api).toHaveBeenCalledWith('/lots?filtre=actifs&per_page=100')

  await userEvent.click(screen.getByRole('button', { name: 'Mozzarella râpée : encore bon' }))
  expect(screen.getByText('1 lot(s) vérifié(s) sur 4, 2 à jeter.')).toBeTruthy()
  expect(screen.getByText('Vérifié')).toBeTruthy()
})

it('throws away all expired batches after confirmation, then reloads', async () => {
  afficher()

  await userEvent.click(await screen.findByRole('button', { name: 'Jeter les 2 lots expirés' }))
  await userEvent.click(screen.getByRole('button', { name: 'Jeter et déclarer' }))

  expect(api).toHaveBeenCalledWith('/lots/jeter-expires', { method: 'POST' })
  expect(await screen.findByText('2 lot(s) expiré(s) jeté(s), pertes déclarées')).toBeTruthy()
  expect(api.mock.calls.filter(([path]) => path.startsWith('/lots?')).length).toBe(2) // list reloaded
})
