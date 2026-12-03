import { useEffect, useRef, useState } from 'react'
import { availability, formatDate, services } from './appointments'
import type { Appointment } from './appointments'
import { applyTheme, readTheme } from './theme'

const steps = ['Prestazione', 'Disponibilità', 'Riepilogo'] as const
const titles = [
  'Prenota una visita',
  'Scegli un appuntamento',
  'Controlla i dettagli',
  'Prenotazione simulata',
]
const descriptions = [
  'Scegli la prestazione che ti serve e consulta gli appuntamenti disponibili.',
  'Confronta date, orari e strutture. Seleziona l’opzione che preferisci.',
  'Verifica prestazione, struttura e orario prima di confermare.',
  'Hai completato il percorso dimostrativo. Nessun appuntamento reale è stato prenotato.',
]

function Details({ appointment }: { appointment: Appointment }) {
  return (
    <dl className="details">
      <div>
        <dt>Struttura</dt>
        <dd>
          {appointment.center}
          <small>{appointment.town}</small>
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

export default function App() {
  const [theme, setTheme] = useState(readTheme)
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  )
  const dark = theme === 'dark' || (theme === 'system' && systemDark)
  const [step, setStep] = useState(0)
  const [serviceId, setServiceId] = useState('')
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(step)
  const service = services.find((item) => item.id === serviceId)
  const selected = appointments.find((item) => item.id === selectedId)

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
            <span aria-hidden="true">+</span> CUP<span className="brand-divider"> / </span>
            <span className="brand-label">Prenotazioni</span>
          </p>
          <button
            type="button"
            className="theme"
            aria-label={dark ? 'Passa al tema chiaro' : 'Passa al tema scuro'}
            title={dark ? 'Passa al tema chiaro' : 'Passa al tema scuro'}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            <span aria-hidden="true">{dark ? '☾' : '☀︎'}</span>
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
                <span className="step-number">{index + 1}</span> {label}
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
                <fieldset aria-describedby={error ? 'errore-appuntamento' : undefined}>
                  <legend>{service?.name}</legend>
                  <div className="availability-list">
                    {appointments.map((item) => (
                      <label className="slot" key={item.id}>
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
                            {item.center} · {item.town}
                          </small>
                        </span>
                        <time className="slot-time" dateTime={item.time}>
                          {item.time}
                        </time>
                      </label>
                    ))}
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
                <Details appointment={selected} />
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
              personali.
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

