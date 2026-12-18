export const CITAS = {
  huecoMinutos: 60,
  minimoMinutos: 30,
  avisoMinutos: 60,
  semanasVisibles: 4,
  endpoint: (import.meta.env.VITE_ENDPOINT_CITAS || '').trim(),
  bloqueos: [],
  recordatorios: [24 * 60, 2 * 60],
}
