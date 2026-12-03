export const services = [
  {
    id: 'cardio',
    name: 'Visita cardiologica',
    preparation: 'Porta con te gli esami cardiologici recenti, come elettrocardiogramma o ecocardiogramma.',
  },
  {
    id: 'eyes',
    name: 'Visita oculistica',
    preparation:
      'Se porti lenti a contatto, toglile il giorno prima. Dopo la visita potresti non poter guidare.',
  },
  {
    id: 'skin',
    name: 'Visita dermatologica',
    preparation: 'Evita creme e trucco sulle zone da controllare il giorno della visita.',
  },
  {
    id: 'ortho',
    name: 'Visita ortopedica',
    preparation: 'Porta radiografie o risonanze già fatte e indossa abiti comodi.',
  },
] as const

export type ServiceId = (typeof services)[number]['id']

/** Priority classes printed on an Italian prescription, with the maximum wait in days. */
export const priorities = [
  { id: 'U', label: 'U · Urgente', days: 3, hint: 'Entro 72 ore' },
  { id: 'B', label: 'B · Breve', days: 10, hint: 'Entro 10 giorni' },
  { id: 'D', label: 'D · Differibile', days: 30, hint: 'Entro 30 giorni' },
  { id: 'P', label: 'P · Programmata', days: 120, hint: 'Entro 120 giorni' },
] as const

export type PriorityId = (typeof priorities)[number]['id']

export type Appointment = {
  id: string
  center: string
  town: string
  distanceKm: number
  date: string
  time: string
}

const centers = [
  { center: 'Ambulatorio Aurora', town: 'Torino', distanceKm: 4 },
  { center: 'Centro medico Dora', town: 'Torino', distanceKm: 7 },
  { center: 'Poliambulatorio del Po', town: 'Settimo Torinese', distanceKm: 12 },
  { center: 'Casa della salute Collina', town: 'Chieri', distanceKm: 19 },
  { center: 'Ospedale di comunità Stura', town: 'Ciriè', distanceKm: 27 },
  { center: 'Presidio sanitario Canavese', town: 'Ivrea', distanceKm: 46 },
]

/** First free day at each centre for each service: the nearest places are the busiest. */
const waits: Record<ServiceId, number[]> = {
  cardio: [38, 24, 9, 6, 2, 1],
  eyes: [55, 41, 16, 12, 8, 4],
  skin: [21, 14, 11, 5, 3, 2],
  ortho: [70, 46, 27, 18, 9, 6],
}

const times = ['08:30', '09:20', '10:40', '11:40', '14:30', '15:10', '16:20']

function isoDay(date: Date): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
}

/**
 * Two free slots per centre, the second a week after the first, sorted by date.
 * Generated from today so the demo never shows dates in the past.
 */
export function availability(serviceId: string, today = new Date()): Appointment[] {
  const wait = waits[serviceId as ServiceId]
  if (!wait) return []
  return centers
    .flatMap((center, index) =>
      [0, 7].map((extra, n) => {
        const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + wait[index] + extra)
        const day = isoDay(date)
        return {
          ...center,
          id: `${serviceId}-${index}-${n}`,
          date: day,
          time: times[(index * 2 + n) % times.length],
        }
      }),
    )
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
}

export function daysUntil(date: string, today = new Date()): number {
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const [y, m, d] = date.split('-').map(Number)
  return Math.round((Date.UTC(y, m - 1, d) - start) / 86_400_000)
}

export function withinPriority(appointment: Appointment, priority: PriorityId, today = new Date()): boolean {
  const limit = priorities.find((p) => p.id === priority)!.days
  return daysUntil(appointment.date, today) <= limit
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date + 'T00:00:00Z'))
}

/** A short code to quote at the desk. Derived from the slot, so the same choice gives the same code. */
export function bookingCode(appointment: Appointment): string {
  let hash = 0
  for (const char of appointment.id + appointment.date) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return 'PR-' + hash.toString(36).toUpperCase().padStart(6, '0').slice(-6)
}

/** A calendar file the visitor can add to their phone. Times are local to Italy. */
export function calendarFile(appointment: Appointment, serviceName: string): string {
  const [h, m] = appointment.time.split(':').map(Number)
  const start = `${appointment.date.replaceAll('-', '')}T${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`
  const endMinutes = h * 60 + m + 30
  const end = `${appointment.date.replaceAll('-', '')}T${String(Math.floor(endMinutes / 60)).padStart(2, '0')}${String(endMinutes % 60).padStart(2, '0')}00`
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CUP demo//IT',
    'BEGIN:VEVENT',
    `UID:${bookingCode(appointment)}@cup-demo`,
    `DTSTART;TZID=Europe/Rome:${start}`,
    `DTEND;TZID=Europe/Rome:${end}`,
    `SUMMARY:${serviceName}`,
    `LOCATION:${appointment.center}\\, ${appointment.town}`,
    `DESCRIPTION:Codice prenotazione ${bookingCode(appointment)}. Prenotazione dimostrativa.`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}
