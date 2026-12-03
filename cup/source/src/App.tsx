import { useEffect, useMemo, useRef, useState } from 'react'
import {
  availability,
  bookingCode,
  calendarFile,
  daysUntil,
  formatDate,
  priorities,
  services,
  withinPriority,
} from './appointments'
import type { Appointment, PriorityId } from './appointments'
import { CalendarIcon, MoonIcon, SunIcon } from './icons'
import { applyTheme, readTheme } from './theme'

const steps = ['Prestazione', 'Disponibilità', 'Riepilogo'] as const
const titles = [
  'Prenota una visita',
  'Scegli un appuntamento',
  'Controlla i dettagli',
  'Prenotazione simulata',
]
const descriptions = [
  'Indica la prestazione e la priorità scritte sulla ricetta: ti mostriamo prima gli appuntamenti nei tempi previsti.',
  'Confronta date, distanza e strutture. Quelli in evidenza rispettano i tempi della tua priorità.',
  'Verifica prestazione, struttura e orario prima di confermare.',
  'Hai completato il percorso dimostrativo. Nessun appuntamento reale è stato prenotato.',
]
const distances = [
  { value: 15, label: 'Entro 15 km' },
  { value: 30, label: 'Entro 30 km' },
  { value: 0, label: 'Qualsiasi distanza' },
]

function Details({ appointment }: { appointment: Appointment }) {
  return (
    <dl className="details">
      <div>
        <dt>Struttura</dt>
        <dd>
          {appointment.center}
          <small>
            {appointment.town} · {appointment.distanceKm} km
          </small>
        </dd>
      </div>
      <div>
        <dt>Data e ora</dt>
        <dd>
          <time dateTime={appointment.date}>{formatDate(appointment.date)}</time>
          <small>Ore {appointment.time}</small>
        </dd>
      </div>
    </dl>
  )
}

function inDays(days: number): string {
  if (days === 0) return 'oggi'
  if (days === 1) return 'domani'
  return `tra ${days} giorni`
}

function downloadCalendar(appointment: Appointment, serviceName: string) {
  const blob = new Blob([calendarFile(appointment, serviceName)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'prenotazione.ics'
  link.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const [theme, setTheme] = useState(readTheme)
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  )
  const dark = theme === 'dark' || (theme === 'system' && systemDark)
  const [step, setStep] = useState(0)
  const [serviceId, setServiceId] = useState('')
  const [priority, setPriority] = useState<PriorityId>('D')
  const [maxKm, setMaxKm] = useState(30)
  const [sort, setSort] = useState<'date' | 'distance'>('date')
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(step)
  const service = services.find((item) => item.id === serviceId)
  const selected = appointments.find((item) => item.id === selectedId)
  const priorityInfo = priorities.find((item) => item.id === priority)!
  const visible = useMemo(() => {
    const near = appointments.filter((item) => maxKm === 0 || item.distanceKm <= maxKm)
    return sort === 'distance'
      ? [...near].sort((a, b) => a.distanceKm - b.distanceKm || a.date.localeCompare(b.date))
      : near
  }, [appointments, maxKm, sort])
  const inTime = visible.filter((item) => withinPriority(item, priority))
  const firstInTime = appointments.find((item) => withinPriority(item, priority))

  useEffect(() => applyTheme(theme), [theme])

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-color-scheme: dark)')
    const update = () => setSystemDark(preference?.matches ?? false)
    preference?.addEventListener('change', update)
    update()
    return () => preference?.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (previousStep.current !== step) heading.current?.focus()
    previousStep.current = step
  }, [step])

  function goTo(next: number) {
    setError('')
    setStep(next)
  }

  return (
    <>
      <a className="skip" href="#contenuto">
        Vai al contenuto
      </a>
      <header className="top">
        <div className="wrap header-inner">
          <p className="brand">
            <span className="brand-mark">
              <CalendarIcon />
            </span>
            CUP<span className="brand-divider"> · </span>
            <span className="brand-label">Prenotazione visite</span>
          </p>
          <button
            type="button"
            className="theme"
            aria-label={dark ? 'Passa al tema chiaro' : 'Passa al tema scuro'}
            title={dark ? 'Passa al tema chiaro' : 'Passa al tema scuro'}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>
      <main
        className={step === 1 ? 'wrap page page--availability' : 'wrap page'}
        id="contenuto"
        tabIndex={-1}
      >
        <nav aria-label="Passaggi della prenotazione">
          <ol className="steps">
            {steps.map((label, index) => (
              <li key={label} aria-current={index === step ? 'step' : undefined} data-done={index < step}>
                <span className="step-number">{index + 1}</span> <span className="step-label">{label}</span>
              </li>
            ))}
          </ol>
        </nav>
        <div className="layout">
          <section className="card" aria-labelledby="titolo">
            {step < 3 && (
              <p className="step-caption">
                Passaggio {step + 1} di {steps.length}
              </p>
            )}
            <h1 id="titolo" ref={heading} tabIndex={-1}>
              {titles[step]}
            </h1>
            <p className="intro">{descriptions[step]}</p>
            {step === 0 && (
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault()
                  if (!service) {
                    setError('Seleziona una prestazione per continuare.')
                    document.getElementById('prestazione')?.focus()
                    return
                  }
                  if (appointments.length === 0) setAppointments(availability(service.id))
                  goTo(1)
                }}
              >
                <label htmlFor="prestazione">Prestazione</label>
                <select
                  id="prestazione"
                  required
                  value={serviceId}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'errore-prestazione' : undefined}
                  onChange={(event) => {
                    setServiceId(event.target.value)
                    setAppointments([])
                    setSelectedId('')
                    setError('')
                  }}
                >
                  <option value="">Seleziona una prestazione</option>
                  {services.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                {error && (
                  <p className="error" id="errore-prestazione" role="alert">
                    {error}
                  </p>
                )}
                <fieldset className="priority">
                  <legend>Priorità sulla ricetta</legend>
                  <p className="field-hint">È la lettera nel riquadro “Priorità” della ricetta del medico.</p>
                  <div className="choices">
                    {priorities.map((item) => (
                      <label className="choice" key={item.id}>
                        <input
                          type="radio"
                          name="priorita"
                          value={item.id}
                          checked={priority === item.id}
                          onChange={() => setPriority(item.id)}
                        />
                        <span>
                          {item.label}
                          <small>{item.hint}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="actions">
                  <button type="submit">
                    Mostra disponibilità <span aria-hidden="true">→</span>
                  </button>
                </div>
              </form>
            )}
            {step === 1 && (
              <form
                className="availability"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (!selected) {
                    setError('Seleziona un appuntamento per continuare.')
                    return
                  }
                  goTo(2)
                }}
              >
                <div className="filters">
                  <label>
                    Distanza
                    <select value={maxKm} onChange={(event) => setMaxKm(Number(event.target.value))}>
                      {distances.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Ordina per
                    <select
                      value={sort}
                      onChange={(event) => setSort(event.target.value as 'date' | 'distance')}
                    >
                      <option value="date">Prima data disponibile</option>
                      <option value="distance">Più vicino</option>
                    </select>
                  </label>
                </div>
                <p className="summary" role="status">
                  {visible.length} appuntamenti · {inTime.length} nei tempi della priorità {priority} (
                  {priorityInfo.hint.toLowerCase()})
                </p>
                {inTime.length === 0 && (
                  <div className="notice">
                    <strong>Nessun appuntamento {priorityInfo.hint.toLowerCase()} con questi filtri.</strong>{' '}
                    {firstInTime && maxKm !== 0 ? (
                      <span>
                        Il primo è a {firstInTime.town}, {firstInTime.distanceKm} km.{' '}
                        <button type="button" className="link" onClick={() => setMaxKm(0)}>
                          Mostra tutte le distanze
                        </button>
                      </span>
                    ) : (
                      <span>
                        L’azienda sanitaria deve comunque garantirti la visita nei tempi: chiedi al CUP il
                        percorso di tutela.
                      </span>
                    )}
                  </div>
                )}
                <fieldset aria-describedby={error ? 'errore-appuntamento' : undefined}>
                  <legend>{service?.name}</legend>
                  <div className="availability-list">
                    {visible.map((item) => {
                      const ok = withinPriority(item, priority)
                      return (
                        <label className={ok ? 'slot' : 'slot slot--late'} key={item.id}>
                          <input
                            type="radio"
                            name="appuntamento"
                            value={item.id}
                            checked={selectedId === item.id}
                            onChange={() => {
                              setSelectedId(item.id)
                              setError('')
                            }}
                          />
                          <span className="slot-info">
                            <strong>
                              <time dateTime={item.date}>{formatDate(item.date)}</time>
                            </strong>
                            <small>
                              {item.center} · {item.town} · {item.distanceKm} km
                            </small>
                            <span className={ok ? 'badge badge--ok' : 'badge'}>
                              {ok ? 'Nei tempi' : 'Oltre i tempi'} · {inDays(daysUntil(item.date))}
                            </span>
                          </span>
                          <time className="slot-time" dateTime={item.time}>
                            {item.time}
                          </time>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
                {error && (
                  <p className="error" id="errore-appuntamento" role="alert">
                    {error}
                  </p>
                )}
                <div className="actions">
                  <button type="button" className="secondary" onClick={() => goTo(0)}>
                    Indietro
                  </button>
                  <button type="submit">
                    Vai al riepilogo <span aria-hidden="true">→</span>
                  </button>
                </div>
              </form>
            )}
            {step >= 2 && selected && (
              <>
                <h2>{service?.name}</h2>
                {step === 3 && (
                  <p className="code">
                    Codice prenotazione <strong>{bookingCode(selected)}</strong>
                  </p>
                )}
                <Details appointment={selected} />
                {!withinPriority(selected, priority) && (
                  <p className="warning">
                    Questo appuntamento è oltre i tempi della priorità {priority} (
                    {priorityInfo.hint.toLowerCase()}).
                  </p>
                )}
                <details className="prepare">
                  <summary>Prima della visita: cosa portare e come prepararsi</summary>
                  <ul>
                    <li>{service?.preparation}</li>
                    <li>Porta la ricetta, la tessera sanitaria e un documento d’identità.</li>
                    <li>
                      Se non puoi venire, disdici almeno 48 ore prima: il posto passa a un’altra persona.
                    </li>
                  </ul>
                </details>
                <div className="actions">
                  {step === 2 ? (
                    <>
                      <button type="button" className="secondary" onClick={() => goTo(1)}>
                        Modifica appuntamento
                      </button>
                      <button type="button" onClick={() => goTo(3)}>
                        Conferma simulazione
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="secondary small"
                        onClick={() => service && downloadCalendar(selected, service.name)}
                      >
                        Aggiungi al calendario
                      </button>
                      <button type="button" className="secondary small" onClick={() => window.print()}>
                        Stampa promemoria
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setServiceId('')
                          setSelectedId('')
                          setAppointments([])
                          goTo(0)
                        }}
                      >
                        Nuova simulazione
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </section>
          <aside className="note" aria-labelledby="demo">
            <span className="tag">Demo</span>
            <h2 id="demo">Una prenotazione di prova</h2>
            <p>
              Strutture e disponibilità sono fittizie. Puoi provare l’intero percorso senza inserire dati
              personali: la priorità della ricetta basta a mostrarti cosa ti spetta.
            </p>
          </aside>
        </div>
      </main>
      <footer>
        <div className="wrap">CUP demo · Progetto di portfolio</div>
      </footer>
    </>
  )
}
