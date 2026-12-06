import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ToastProvider, useToast } from './Toast'

function Declencheur({ action }) {
  const toast = useToast()
  return <button onClick={() => toast('Poulet cuit marqué comme consommé', 'succes', action)}>Consommé</button>
}

it('shows the toast action and runs it once, closing the toast', async () => {
  const annuler = vi.fn()
  render(<ToastProvider><Declencheur action={{ label: 'Annuler', onClick: annuler }} /></ToastProvider>)

  await userEvent.click(screen.getByRole('button', { name: 'Consommé' }))
  expect(screen.getByText('Poulet cuit marqué comme consommé')).toBeTruthy()

  await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
  expect(annuler).toHaveBeenCalledOnce()
  expect(screen.queryByText('Poulet cuit marqué comme consommé')).toBeNull()
})

it('has no action button for a plain toast', async () => {
  render(<ToastProvider><Declencheur /></ToastProvider>)
  await userEvent.click(screen.getByRole('button', { name: 'Consommé' }))
  expect(screen.queryByRole('button', { name: 'Annuler' })).toBeNull()
})
