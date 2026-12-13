import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { api } from '../api/client'
import Assistant from './Assistant'

vi.mock('../api/client', () => ({ api: vi.fn() }))

it('sends the question and shows the answer as a list, then a French error when Gemini fails', async () => {
  api.mockResolvedValueOnce({ reponse: 'Deux lots expirent bientôt :\n- **Poulet cuit**, dans 3 h\n- Steak haché, dans 5 h' })
    .mockRejectedValueOnce(new Error('La limite gratuite de Gemini est atteinte. Réessayez dans quelques minutes ou demain.'))
  render(<Assistant />)
  await userEvent.click(screen.getByRole('button', { name: 'Assistant' }))

  await userEvent.click(screen.getByRole('button', { name: 'Qu’est-ce qui expire aujourd’hui ?' }))
  expect(api).toHaveBeenCalledWith('/assistant', { method: 'POST', body: { message: 'Qu’est-ce qui expire aujourd’hui ?' } })
  expect(await screen.findByText('Deux lots expirent bientôt :')).toBeTruthy()
  expect(screen.getByText('Poulet cuit, dans 3 h').tagName).toBe('LI') // bullets become a list, ** is removed
  expect(screen.getByText('Steak haché, dans 5 h').tagName).toBe('LI')

  await userEvent.type(screen.getByLabelText('Votre question'), 'Et demain ?')
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer' }))
  expect(await screen.findByText(/La limite gratuite de Gemini est atteinte/)).toBeTruthy()
})
