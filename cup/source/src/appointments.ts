export const services = [
  { id: 'cardio', name: 'Visita cardiologica' },
  { id: 'eyes', name: 'Visita oculistica' },
  { id: 'skin', name: 'Visita dermatologica' },
  { id: 'ortho', name: 'Visita ortopedica' },
] as const

export type Appointment = {
  id: string
  center: string
  town: string
  date: string
  time: string
}

const centers = [
  { center: 'Ambulatorio Aurora', town: 'Torino', time: '09:20' },
  { center: 'Centro medico Dora', town: 'Torino', time: '11:40' },
  { center: 'Poliambulatorio del Po', town: 'Settimo Torinese', time: '15:10' },
]

export function availability(serviceId: string, today = new Date()): Appointment[] {
  const offset = services.findIndex((service) => service.id === serviceId)
  if (offset < 0) return []
  return centers.map((center, index) => {
    const date = new Date(today)
    date.setDate(date.getDate() + 2 + offset + index * 3)
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((part) => String(part).padStart(2, '0'))
      .join('-')
    return { ...center, id: `${serviceId}-${day}-${index}`, date: day }
  })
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

