const pad = (n) => String(n).padStart(2, '0')
const aISO = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`
const partir = (iso) => iso.split('-').map(Number)

export function ahoraMadrid() {
  const p = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date())
  const g = (t) => Number(p.find((x) => x.type === t).value)
  return { iso: aISO(g('year'), g('month'), g('day')), minutos: g('hour') * 60 + g('minute') }
}

export function sumarDias(iso, n) {
  const [y, m, d] = partir(iso)
  const dt = new Date(Date.UTC(y, m - 1, d + n))
  return aISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
}

export const diaSemana = (iso) => {
  const [y, m, d] = partir(iso)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export const lunesDe = (iso) => sumarDias(iso, -((diaSemana(iso) + 6) % 7))

export function formatear(iso, opciones) {
  const [y, m, d] = partir(iso)
  return new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', ...opciones }).format(new Date(Date.UTC(y, m - 1, d, 12)))
}

export const horaTxt = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`
export const aMinutos = (txt) => { const [h, m] = txt.split(':').map(Number); return h * 60 + m }

export function iniciosDelDia(turnos, paso) {
  const out = []
  for (const [a, c] of turnos || []) for (let t = a * 60; t + paso <= c * 60; t += paso) out.push(t)
  return out
}

export function estaBloqueado(bloqueos, iso, inicio, paso) {
  return bloqueos.some((b) => {
    if (b.fecha !== iso) return false
    if (!b.desde || !b.hasta) return true
    return inicio < aMinutos(b.hasta) && inicio + paso > aMinutos(b.desde)
  })
}

const esc = (t) => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
const sello = (iso, min) => `${iso.replace(/-/g, '')}T${pad(Math.floor(min / 60))}${pad(min % 60)}00`

const ZONA = [
  'BEGIN:VTIMEZONE', 'TZID:Europe/Madrid',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE',
]

export function crearICS({ iso, inicio, duracion, titulo, descripcion, lugar, avisos }) {
  const alarmas = avisos.flatMap((min) => [
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(titulo)}`, `TRIGGER:-PT${min}M`, 'END:VALARM',
  ])
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Peluqueria//Citas//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...ZONA,
    'BEGIN:VEVENT',
    `UID:${Date.now()}-${iso}-${inicio}@peluqueria`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART;TZID=Europe/Madrid:${sello(iso, inicio)}`,
    `DTEND;TZID=Europe/Madrid:${sello(iso, inicio + duracion)}`,
    `SUMMARY:${esc(titulo)}`,
    `DESCRIPTION:${esc(descripcion)}`,
    `LOCATION:${esc(lugar)}`,
    ...alarmas,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
}

export function descargarICS(contenido, nombre = 'cita.ics') {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function enlaceGoogleCalendar({ iso, inicio, duracion, titulo, descripcion, lugar }) {
  const q = new URLSearchParams({
    action: 'TEMPLATE', text: titulo, details: descripcion, location: lugar, ctz: 'Europe/Madrid',
    dates: `${sello(iso, inicio)}/${sello(iso, inicio + duracion)}`,
  })
  return `https://calendar.google.com/calendar/render?${q}`
}
