import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { availability } from './appointments'

afterEach(() => {
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('booking demo', () => {
  it('applies and remembers the chosen theme across visits', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    await user.selectOptions(screen.getByLabelText('Tema'), 'dark')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    unmount()

    render(<App />)
    expect(screen.getByLabelText('Tema')).toHaveValue('dark')
    await user.selectOptions(screen.getByLabelText('Tema'), 'light')
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  })

  it('lets visitors review, change, confirm and reset a simulated appointment', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /mostra disponibilità/i }))
    expect(screen.getByRole('alert')).toHaveTextContent('Seleziona una prestazione')
    await user.selectOptions(screen.getByLabelText('Prestazione'), 'cardio')
    await user.click(screen.getByRole('button', { name: /mostra disponibilità/i }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: /vai al riepilogo/i }))
    expect(screen.getByRole('alert')).toHaveTextContent('Seleziona un appuntamento')
    await user.click(screen.getAllByRole('radio')[0])
    await user.click(screen.getByRole('button', { name: /vai al riepilogo/i }))
    expect(screen.getByText('Ambulatorio Aurora')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Modifica appuntamento' }))
    expect(screen.getAllByRole('radio')[0]).toBeChecked()
    await user.click(screen.getAllByRole('radio')[1])
    await user.click(screen.getByRole('button', { name: /vai al riepilogo/i }))
    await user.click(screen.getByRole('button', { name: 'Conferma simulazione' }))
    expect(screen.getByRole('heading', { name: 'Prenotazione simulata' })).toBeVisible()
    expect(screen.getByText('Centro medico Dora')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Nuova simulazione' }))
    expect(screen.getByLabelText('Prestazione')).toHaveValue('')
  })

  it('generates chronological future dates across a year boundary', () => {
    const today = new Date(2026, 11, 30)
    expect(availability('cardio', today).map((appointment) => appointment.date)).toEqual([
      '2027-01-01',
      '2027-01-04',
      '2027-01-07',
    ])
    expect(availability('unknown', today)).toEqual([])
  })
})

