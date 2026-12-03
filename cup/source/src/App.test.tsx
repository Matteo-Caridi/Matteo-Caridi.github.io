import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { availability, bookingCode, calendarFile, withinPriority } from './appointments'

afterEach(() => {
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('booking demo', () => {
  it('applies and remembers the chosen theme across visits', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Passa al tema scuro' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    unmount()

    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Passa al tema chiaro' }))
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
    expect(screen.getByText('Ospedale di comunità Stura')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Modifica appuntamento' }))
    expect(screen.getAllByRole('radio')[0]).toBeChecked()
    await user.click(screen.getAllByRole('radio')[1])
    await user.click(screen.getByRole('button', { name: /vai al riepilogo/i }))
    await user.click(screen.getByRole('button', { name: 'Conferma simulazione' }))
    expect(screen.getByRole('heading', { name: 'Prenotazione simulata' })).toBeVisible()
    expect(screen.getByText(/^PR-/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Nuova simulazione' }))
    expect(screen.getByLabelText('Prestazione')).toHaveValue('')
  })

  it('generates chronological future dates across a year boundary', () => {
    const today = new Date(2026, 11, 30)
    const dates = availability('cardio', today).map((appointment) => appointment.date)
    expect(dates.slice(0, 3)).toEqual(['2026-12-31', '2027-01-01', '2027-01-05'])
    expect([...dates].sort()).toEqual(dates)
    expect(availability('unknown', today)).toEqual([])
  })

  it('marks which appointments respect the priority on the prescription', () => {
    const today = new Date(2026, 11, 3)
    const slots = availability('ortho', today)
    expect(slots.filter((slot) => withinPriority(slot, 'B', today)).map((slot) => slot.town)).toEqual([
      'Ivrea',
      'Ciriè',
    ])
    expect(slots.every((slot) => withinPriority(slot, 'P', today))).toBe(true)
  })

  it('shrinks the list by distance and explains when nothing nearby is in time', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.selectOptions(screen.getByLabelText('Prestazione'), 'ortho')
    await user.click(screen.getByRole('radio', { name: /B · Breve/ }))
    await user.click(screen.getByRole('button', { name: /mostra disponibilità/i }))
    await user.selectOptions(screen.getByLabelText('Distanza'), '15')
    expect(screen.getByText(/Nessun appuntamento entro 10 giorni/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Mostra tutte le distanze' }))
    expect(screen.getByLabelText('Distanza')).toHaveValue('0')
  })

  it('builds a calendar file for the chosen slot', () => {
    const [slot] = availability('cardio', new Date(2026, 11, 3))
    const ics = calendarFile(slot, 'Visita cardiologica')
    expect(ics).toContain('DTSTART;TZID=Europe/Rome:20261204T')
    expect(ics).toContain(`UID:${bookingCode(slot)}@cup-demo`)
  })
})
