import { useState, useEffect, useMemo } from 'react'
import './App.css'
import Citas from './citas/Citas'

const NEGOCIO = {
  nombre: 'Tu Peluquería',

  whatsapp: '34 600 00 00 00',
  whatsappVisible: '600 00 00 00',
  telefonos: ['600 00 00 00'],
  instagram: 'tu_peluqueria',
  direccion: ['Calle de Ejemplo, 1', '28001 Madrid'],
  mapa: 'https://maps.google.com/maps?q=40.4168,-3.7038&z=17&output=embed',
}

const MENSAJE = encodeURIComponent('Hola, me gustaría reservar una cita.')

const WHATSAPP = String(NEGOCIO.whatsapp).replace(/\D/g, '')
const LINK_WHATSAPP = `https://wa.me/${WHATSAPP}?text=${MENSAJE}`

const TURNOS = [[10, 14], [15, 20]]
const HORARIO_SEMANA = [null, TURNOS, TURNOS, TURNOS, TURNOS, TURNOS, TURNOS]
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const ORDEN_TABLA = [1, 2, 3, 4, 5, 6, 0]

const SERVICIOS = [
  {
    icono: 'tijeras',
    titulo: 'Corte de cabello',
    resumen: 'Un corte que se adapta a tu cara y a tu día a día.',
    detalle:
      'Antes de cortar, hablamos contigo y miramos tu tipo de pelo. Te decimos qué funciona y qué no, con honestidad.',
    incluye: ['Corte clásico', 'Corte moderno', 'Peinados para eventos'],
    ideal: 'Quieres cambiar de look, o llevas tiempo sin cortarte y no sabes por dónde empezar.',
  },
  {
    icono: 'extensiones',
    titulo: 'Extensiones',
    resumen: 'Más largo, más volumen o un cambio de look sin esperar a que crezca.',
    detalle:
      'Primero miramos tu pelo y lo que buscas, y te explicamos qué tipo de extensión te conviene y cómo cuidarla en casa. Sin compromiso.',
    incluye: ['Extensiones de clip', 'Extensiones de queratina', 'Extensiones de cinta', 'Mantenimiento y retirada'],
    ideal: 'Quieres más largo o más volumen, o tienes un evento y quieres cambiar de look sin cortarte ni teñirte.',
  },
  {
    icono: 'color',
    titulo: 'Color y mechas',
    resumen: 'Desde tapar canas hasta un tono nuevo, cuidando tu pelo.',
    detalle:
      'Te enseñamos el resultado esperado antes de empezar y usamos productos de calidad para que el cabello quede sano.',
    incluye: ['Color completo', 'Mechas y balayage', 'Corrección de color'],
    ideal: 'Quieres tapar canas, aclarar o probar un tono nuevo sin estropear tu pelo.',
  },
  {
    icono: 'facial',
    titulo: 'Limpieza facial',
    resumen: 'Un rato para ti y una piel más descansada.',
    detalle:
      'Tratamientos personalizados según cómo esté tu piel ese día. Te explicamos cada paso y qué hacer en casa.',
    incluye: ['Limpieza profunda', 'Hidratación facial', 'Tratamientos antiedad'],
    ideal: 'Notas la piel apagada o seca, o simplemente quieres desconectar un rato.',
  },

]

const PRODUCTOS = [
  { nombre: 'Mascarilla capilar', precio: '0', desc: 'Fortaleza de hebra y evita pérdida de pelo.', tipo: 'cabello', envase: 'bote', color: '#8fa58b' },
  { nombre: 'Gotero capilar', precio: '0', desc: 'Fortaleza de hebra y evita pérdida de pelo.', tipo: 'cabello', envase: 'bote', color: '#8fa58b' },
  { nombre: 'Línea pelo risado', precio: '0', desc: 'Productos para pelo encrespado risado.', tipo: 'cabello', envase: 'bote', color: '#b1b15c' },
  { nombre: 'Línea todo tipo', precio: '0', desc: 'Productos para todo tipo de pelo.', tipo: 'cabello', envase: 'bote', color: '#61a78c' },
  { nombre: 'Perling y Tonic', precio: '0', desc: 'Productos para limpiar el cuero cabelludo y evitar la caída.', tipo: 'cabello', envase: 'bote', color: '#61a76d' },
  { nombre: 'Línea pelo graso', precio: '0', desc: 'Productos para pelo graso.', tipo: 'cabello', envase: 'bote', color: '#61a76d' },
]

const PASOS = [
  { t: 'Escríbenos o llámanos', d: 'Por WhatsApp o teléfono. Elegimos juntos el día y la hora que mejor te vaya.' },
  { t: 'Cuéntanos qué buscas', d: 'Si no sabes cómo explicarlo, no pasa nada: enséñanos una foto o dinos cómo te sientes con tu pelo.' },
  { t: 'Nos ponemos a ello', d: 'Te vamos explicando lo que hacemos en cada momento, sin tecnicismos.' },
  { t: 'Te llevas la rutina a casa', d: 'Te enseñamos a peinarte y qué productos te convienen, sin obligación de comprar.' },
]

const PREGUNTAS = [
  { p: '¿Tengo que pedir cita?', r: 'Te recomendamos reservar para asegurar tu hueco. Escríbenos por WhatsApp y te respondemos.' },
  { p: '¿Y si no sé qué quiero hacerme?', r: 'Es lo más normal. Cuéntanos cómo vives tu pelo o tu piel y te proponemos opciones, sin presión.' },
  { p: '¿Cuánto dura un servicio?', r: 'Depende de lo que te hagas. Al reservar te damos una estimación para que organices tu día.' },
  { p: '¿Puedo comprar los productos que usáis?', r: 'Sí. Si te gusta alguno te explicamos cómo usarlo. Nunca es obligatorio llevarse nada.' },
]

const archivosProductos = import.meta.glob('./productos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default',
})

const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const RANGO_EXT = { webp: 0, avif: 0, jpg: 1, jpeg: 1, png: 2 }
const sinExt = (r) => r.replace(/\.[^./]+$/, '').toLowerCase()
function sinDuplicados(rutas) {
  const mejor = new Map()
  for (const r of rutas) {
    const rango = RANGO_EXT[r.split('.').pop().toLowerCase()] ?? 3
    const previa = mejor.get(sinExt(r))
    if (!previa || rango < previa.rango) mejor.set(sinExt(r), { r, rango })
  }
  return rutas.filter((r) => mejor.get(sinExt(r)).r === r)
}

function leerNombreFoto(ruta) {
  const base = decodeURIComponent(ruta.split('/').pop()).replace(/\.[^.]+$/, '').replace(/^\d+[\s._-]+/, '')
  const partes = base.split('__').map((x) => x.trim()).filter(Boolean)
  let tipo
  let precio
  if (partes.length > 1 && ['cabello', 'rostro'].includes(slug(partes[0]))) tipo = slug(partes.shift())
  if (partes.length > 1 && /^\d+([.,]\d+)?$/.test(partes[partes.length - 1])) precio = partes.pop().replace(',', '.')
  return { nombre: partes.join(' ').replace(/[-_]+/g, ' ').trim(), tipo, precio, src: archivosProductos[ruta] }
}

function obtenerProductos() {
  const fotos = sinDuplicados(Object.keys(archivosProductos).sort()).map(leerNombreFoto).filter((f) => f.nombre)
  const usadas = new Set()
  const base = PRODUCTOS.map((p) => {
    const f = fotos.find((x) => !usadas.has(x) && slug(x.nombre) === slug(p.nombre))
    if (f) usadas.add(f)
    return { ...p, imagen: f?.src, precio: Number(p.precio) > 0 ? p.precio : f?.precio ?? p.precio }
  })
  const nuevos = fotos.filter((f) => !usadas.has(f)).map((f) => ({ nombre: f.nombre, tipo: f.tipo, precio: f.precio, desc: '', imagen: f.src }))
  return [...base, ...nuevos]
}

const archivosFondo = import.meta.glob('./fondo/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default',
})

const FOTOS_EJEMPLO = [
  'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=700&h=900&fit=crop',
  'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=700&h=900&fit=crop',
  'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=700&h=900&fit=crop',
  'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=700&h=900&fit=crop',
  'https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=700&h=900&fit=crop',
  'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=700&h=900&fit=crop',
]

function obtenerFotos() {
  const propias = sinDuplicados(Object.keys(archivosFondo).sort()).map((ruta) => archivosFondo[ruta])
  return propias.length > 0 ? propias : FOTOS_EJEMPLO
}

function rellenar(lista, min) {
  const out = []
  while (out.length < min) out.push(...lista)
  return out
}

function ahoraEnMadrid() {
  const partes = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const get = (tipo) => partes.find((p) => p.type === tipo)?.value
  const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
  return { dia, minutos: Number(get('hour')) * 60 + Number(get('minute')) }
}

const hh = (h) => `${String(h).padStart(2, '0')}:00`

function calcularEstado() {
  const { dia, minutos } = ahoraEnMadrid()
  const hoy = HORARIO_SEMANA[dia]
  if (hoy) {
    for (const [a, c] of hoy) {
      if (minutos >= a * 60 && minutos < c * 60) {
        return { abierto: true, dia, texto: 'Abierto ahora', detalle: `Cerramos a las ${hh(c)}` }
      }
    }
    const proximo = hoy.find(([a]) => minutos < a * 60)
    if (proximo) return { abierto: false, dia, texto: 'Cerrado ahora', detalle: `Abrimos hoy a las ${hh(proximo[0])}` }
  }
  for (let i = 1; i <= 7; i++) {
    const d = (dia + i) % 7
    if (HORARIO_SEMANA[d]) {
      const cuando = i === 1 ? 'mañana' : `el ${DIAS[d].toLowerCase()}`
      return { abierto: false, dia, texto: 'Cerrado ahora', detalle: `Abrimos ${cuando} a las ${hh(HORARIO_SEMANA[d][0][0])}` }
    }
  }
  return { abierto: false, dia, texto: 'Cerrado ahora', detalle: '' }
}

function Icono({ nombre, size = 26 }) {
  const props = {
    width: size, height: size, viewBox: '0 0 32 32', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
    'aria-hidden': true,
  }
  switch (nombre) {
    case 'tijeras':
      return (<svg {...props}><circle cx="9" cy="24" r="4" /><circle cx="23" cy="24" r="4" /><path d="M11.5 21 24 5M20.5 21 8 5" /></svg>)
    case 'extensiones':
      return (<svg {...props}><path d="M10 4c4 5-4 9 0 14s-4 9 0 10M16 4c4 5-4 9 0 14s-4 9 0 10M22 4c4 5-4 9 0 14s-4 9 0 10" /></svg>)
    case 'color':
      return (<svg {...props}><path d="M16 4c5 6 8 10 8 14a8 8 0 0 1-16 0c0-4 3-8 8-14Z" /><path d="M12 19a4 4 0 0 0 4 4" /></svg>)
    case 'facial':
      return (<svg {...props}><path d="M16 4l2.2 6.3L25 12l-6.8 1.7L16 20l-2.2-6.3L7 12l6.8-1.7L16 4Z" /><path d="M25 21l1 2.8 2.8 1-2.8 1L25 28.6l-1-2.8-2.8-1 2.8-1 1-2.8Z" /></svg>)
    case 'manos':
      return (<svg {...props}><path d="M10 17V8a2 2 0 0 1 4 0v6m0-8a2 2 0 0 1 4 0v8m0-6a2 2 0 0 1 4 0v10c0 5-3 9-8 9-4 0-6-2-8-5l-3-5a2 2 0 0 1 3-2l2 2" /></svg>)
    case 'whatsapp':
      return (<svg {...props} strokeWidth={1.8}><path d="M5 27l1.6-5.6A11 11 0 1 1 10.7 25.4L5 27Z" /><path d="M12 11.5c0 4.5 4 8.5 8.5 8.5l1.5-2-3-1.5-1 1c-1.5-.6-2.900-2-3.500-3.500l1-1L14 10l-2 1.500Z" /></svg>)
    case 'telefono':
      return (<svg {...props}><path d="M8 5h4l2 6-3 2a14 14 0 0 0 7 7l2-3 6 2v4a3 3 0 0 1-3 3C13 26 6 19 5 8a3 3 0 0 1 3-3Z" /></svg>)
    case 'instagram':
      return (<svg {...props}><rect x="5" y="5" width="22" height="22" rx="6" /><circle cx="16" cy="16" r="5" /><circle cx="23" cy="9" r=".6" fill="currentColor" /></svg>)
    case 'pin':
      return (<svg {...props}><path d="M16 28s9-7.600 9-15a9 9 0 0 0-18 0c0 7.400 9 15 9 15Z" /><circle cx="16" cy="13" r="3.200" /></svg>)
    case 'coche':
      return (<svg {...props}><path d="M6 20v-4l2.500-6h15L26 16v4M6 20h20M6 20v4h4v-4M26 20v4h-4v-4" /><circle cx="11" cy="17" r="1" fill="currentColor" /><circle cx="21" cy="17" r="1" fill="currentColor" /></svg>)
    case 'reloj':
      return (<svg {...props}><circle cx="16" cy="16" r="11" /><path d="M16 9v7l4.500 3" /></svg>)
    default:
      return null
  }
}

function Envase({ tipo, color }) {
  const base = { viewBox: '0 0 120 160', 'aria-hidden': true, className: 'envase' }
  const tapa = '#2a1a27'
  const etiqueta = 'rgba(255,255,255,.82)'
  switch (tipo) {
    case 'botella':
      return (
        <svg {...base}>
          <rect x="50" y="8" width="20" height="16" rx="3" fill={tapa} />
          <rect x="44" y="22" width="32" height="10" rx="3" fill={tapa} opacity=".85" />
          <rect x="30" y="30" width="60" height="120" rx="18" fill={color} />
          <rect x="40" y="62" width="40" height="46" rx="6" fill={etiqueta} />
          <path d="M60 74c5 6 7 9 7 12a7 7 0 0 1-14 0c0-3 2-6 7-12Z" fill={color} opacity=".7" />
          <rect x="36" y="38" width="6" height="96" rx="3" fill="#fff" opacity=".18" />
        </svg>
      )
    case 'bote':
      return (
        <svg {...base}>
          <rect x="22" y="48" width="76" height="22" rx="8" fill={tapa} />
          <rect x="26" y="66" width="68" height="84" rx="14" fill={color} />
          <rect x="36" y="86" width="48" height="40" rx="6" fill={etiqueta} />
          <circle cx="60" cy="106" r="9" fill={color} opacity=".7" />
          <rect x="31" y="74" width="5" height="66" rx="2.500" fill="#fff" opacity=".18" />
        </svg>
      )
    case 'gotero':
      return (
        <svg {...base}>
          <ellipse cx="60" cy="14" rx="12" ry="12" fill={tapa} />
          <rect x="52" y="22" width="16" height="22" fill={tapa} opacity=".85" />
          <rect x="40" y="42" width="40" height="12" rx="3" fill={tapa} />
          <rect x="34" y="52" width="52" height="98" rx="14" fill={color} />
          <rect x="42" y="82" width="36" height="38" rx="5" fill={etiqueta} />
          <rect x="39" y="60" width="5" height="80" rx="2.500" fill="#fff" opacity=".2" />
        </svg>
      )
    default:
      return (
        <svg {...base}>
          <path d="M34 20h52l-6 112a6 6 0 0 1-6 6H46a6 6 0 0 1-6-6L34 20Z" fill={color} />
          <rect x="34" y="8" width="52" height="14" rx="3" fill={tapa} opacity=".85" />
          <rect x="44" y="140" width="32" height="10" rx="3" fill={tapa} />
          <rect x="44" y="56" width="32" height="40" rx="5" fill={etiqueta} />
          <rect x="41" y="30" width="5" height="90" rx="2.500" fill="#fff" opacity=".18" />
        </svg>
      )
  }
}

export default function App() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [estado, setEstado] = useState(calcularEstado)
  const [filtro, setFiltro] = useState('todos')

  const [movimiento, setMovimiento] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const id = setInterval(() => setEstado(calcularEstado()), 60000)
    return () => clearInterval(id)
  }, [])

  const fotos = useMemo(() => obtenerFotos(), [])
  const fila1 = useMemo(() => rellenar(fotos, 6), [fotos])
  const fila2 = useMemo(() => {
    const giro = Math.max(1, Math.floor(fotos.length / 2))
    return rellenar([...fotos.slice(giro), ...fotos.slice(0, giro)], 8)
  }, [fotos])

  const catalogo = useMemo(() => obtenerProductos(), [])
  const productos = catalogo.filter((p) => filtro === 'todos' || p.tipo === filtro)
  const cerrarMenu = () => setMenuAbierto(false)

  return (
    <div className="app">
      <a className="saltar" href="#servicios">Saltar al contenido</a>

      <header className="nav">
        <div className="nav-in">
          <a href="#inicio" className="marca" onClick={cerrarMenu}>
            <span className="marca-logo"><Icono nombre="tijeras" size={20} /></span>
            <span className="marca-nombre">{NEGOCIO.nombre}</span>
          </a>

          <nav className={`nav-links ${menuAbierto ? 'abierto' : ''}`} aria-label="Principal">
            <a href="#servicios" onClick={cerrarMenu}>Servicios</a>
            <a href="#primera-visita" onClick={cerrarMenu}>Tu primera visita</a>
            <a href="#productos" onClick={cerrarMenu}>Productos</a>
            <a href="#horarios" onClick={cerrarMenu}>Horarios</a>
            <a href="#ubicacion" onClick={cerrarMenu}>Cómo llegar</a>
            <a href="#citas" className="boton boton-nav" onClick={cerrarMenu}>Reservar cita</a>
          </nav>

          <button
            className={`hamburguesa ${menuAbierto ? 'abierto' : ''}`}
            onClick={() => setMenuAbierto(!menuAbierto)}
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuAbierto}
          >
            <span /><span /><span />
          </button>
        </div>
      </header>

      <section id="inicio" className="portada">
        <div className="fondo-caja">
          <div className={`cinta-fondo ${movimiento ? '' : 'quieto'}`} aria-hidden="true">
            <div className="cinta cinta-izq">
              {[...fila1, ...fila1].map((src, i) => (
                <div className="foto" key={i}><img src={src} alt="" loading="eager" decoding="async" fetchPriority={i === 0 ? 'high' : 'auto'} /></div>
              ))}
            </div>
            <div className="cinta cinta-der">
              {[...fila2, ...fila2].map((src, i) => (
                <div className="foto" key={i}><img src={src} alt="" loading="lazy" decoding="async" /></div>
              ))}
            </div>
          </div>
        </div>
        <div className="portada-velo" />
        <button type="button" className="mov-control" onClick={() => setMovimiento(!movimiento)} aria-pressed={movimiento}>
          <span className="mov-icono" aria-hidden="true">{movimiento ? '❚❚' : '▶'}</span>
          {movimiento ? 'Pausar movimiento' : 'Activar movimiento'}
        </button>

        <div className="portada-in">
          <div className={`estado ${estado.abierto ? 'abierto' : 'cerrado'}`} role="status">
            <span className="punto" />
            <strong>{estado.texto}</strong>
            {estado.detalle && <span className="estado-detalle">{estado.detalle}</span>}
          </div>

          <h1>Ven como estás. Sal sintiéndote a gusto.</h1>
          <p className="portada-texto">
            Peluquería y estética con trato cercano. Si es tu primera vez o no sabes por dónde
            empezar, te lo explicamos todo paso a paso y sin prisas.
          </p>

          <div className="portada-botones">
            <a href="#citas" className="boton boton-claro">Reservar mi cita</a>
            <a href="#servicios" className="boton boton-borde">Ver qué hacemos</a>
          </div>

          <ul className="garantias">
            <li>Consulta sin compromiso</li>
            <li>Te explicamos cada paso</li>
            <li>Productos profesionales</li>
          </ul>
        </div>
      </section>

      <section id="servicios" className="seccion">
        <div className="contenedor dos-col">
          <div className="encabezado sticky">
            <h2>Lo que hacemos, explicado fácil</h2>
            <p>
              Toca cada servicio para ver qué incluye y para quién va bien. Si dudas entre varios, escríbenos
              y te aconsejamos.
            </p>
          </div>

          <div className="servicios-lista">
            {SERVICIOS.map((s, i) => (
              <details className="servicio" key={s.titulo} name="servicios" open={i === 0}>
                <summary>
                  <span className="servicio-icono"><Icono nombre={s.icono} /></span>
                  <span className="servicio-cab">
                    <h3>{s.titulo}</h3>
                    <span>{s.resumen}</span>
                  </span>
                  <span className="mas" aria-hidden="true" />
                </summary>
                <div className="servicio-cuerpo">
                  <p>{s.detalle}</p>
                  <ul className="chips">
                    {s.incluye.map((x) => <li key={x}>{x}</li>)}
                  </ul>
                  <p className="ideal"><strong>Te irá bien si:</strong> {s.ideal}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="primera-visita" className="seccion seccion-oscura">
        <div className="contenedor">
          <div className="encabezado ancho">
            <h2>Tu primera visita, paso a paso</h2>
            <p>Sin sorpresas ni palabras raras. Así será tu primera visita.</p>
          </div>
          <ol className="pasos">
            {PASOS.map((p, i) => (
              <li key={p.t}>
                <span className="paso-num">{i + 1}</span>
                <h3>{p.t}</h3>
                <p>{p.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Citas negocio={NEGOCIO} horario={HORARIO_SEMANA} servicios={SERVICIOS} />

      <section id="productos" className="seccion">
        <div className="contenedor">
          <div className="encabezado fila-enc">
            <div>
              <h2>Para cuidarte también en casa</h2>
              <p>Los productos que usamos y recomendamos. Pregúntanos cuál es el tuyo.</p>
            </div>
            <div className="filtros" role="group" aria-label="Filtrar productos">
              {[['todos', 'Todos'], ['cabello', 'Cabello'], ['rostro', 'Rostro']].map(([k, n]) => (
                <button key={k} className={filtro === k ? 'activo' : ''} onClick={() => setFiltro(k)} aria-pressed={filtro === k}>
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="productos">
            {productos.map((p) => (
              <article className="producto" key={p.nombre}>
                <div className={`producto-foto ${p.imagen ? 'con-foto' : ''}`} style={{ '--tono': p.color || '#e6ece2' }}>
                  {p.imagen
                    ? <img src={p.imagen} alt={p.nombre} loading="lazy" decoding="async" />
                    : <Envase tipo={p.envase || 'bote'} color={p.color || '#8fa58b'} />}
                </div>
                <div className="producto-info">
                  <h3>{p.nombre}</h3>
                  {p.desc && <p>{p.desc}</p>}
                  {Number(p.precio) > 0 && <span className="precio">{String(p.precio).replace('.', ',')} €</span>}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="horarios" className="seccion seccion-suave">
        <div className="contenedor dos-col">
          <div className="encabezado">
            <h2>Cuándo puedes venir</h2>
            <p>Abrimos de lunes a sábado, con una pausa al mediodía. Los domingos descansamos.</p>
            <div className={`estado estado-claro ${estado.abierto ? 'abierto' : 'cerrado'}`}>
              <span className="punto" />
              <strong>{estado.texto}</strong>
              {estado.detalle && <span className="estado-detalle">{estado.detalle}</span>}
            </div>
            <p className="nota">Recomendamos reservar cita para asegurar tu hueco.</p>
          </div>

          <table className="tabla-horario">
            <caption className="solo-lectores">Horario semanal</caption>
            <tbody>
              {ORDEN_TABLA.map((d) => {
                const h = HORARIO_SEMANA[d]
                return (
                  <tr key={d} className={d === estado.dia ? 'hoy' : ''}>
                    <th scope="row">{DIAS[d]}{d === estado.dia && <span className="hoy-tag">hoy</span>}</th>
                    <td>{h ? h.map(([a, c]) => `${hh(a)} a ${hh(c)}`).join('  ·  ') : 'Cerrado'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section id="ubicacion" className="seccion">
        <div className="contenedor dos-col invertir">
          <div className="encabezado">
            <h2>Cómo llegar</h2>
            <p>Estamos en el centro de la ciudad, fáciles de encontrar.</p>
            <ul className="datos">
              <li>
                <Icono nombre="pin" />
                <div>
                  <h3>Dirección</h3>
                  {NEGOCIO.direccion.map((l) => <p key={l}>{l}</p>)}
                </div>
              </li>
              <li>
                <Icono nombre="coche" />
                <div>
                  <h3>Acceso</h3>
                  <p>Fácil acceso en coche y transporte público. Aparcamiento cercano.</p>
                </div>
              </li>
              <li>
                <Icono nombre="reloj" />
                <div>
                  <h3>Para reconocernos</h3>
                  <p>En pleno centro, junto al parque y a la farmacia del barrio.</p>
                </div>
              </li>
            </ul>
          </div>
          <div className="mapa">
            <iframe
              src={NEGOCIO.mapa}
              title="Mapa de ubicación"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      <section className="seccion seccion-suave">
        <div className="contenedor dos-col">
          <div className="encabezado">
            <h2>Preguntas que nos hacen a menudo</h2>
            <p>Si tu duda no está aquí, pregúntanos sin miedo.</p>
          </div>
          <div className="preguntas">
            {PREGUNTAS.map((q) => (
              <details key={q.p}>
                <summary>{q.p}<span className="mas" aria-hidden="true" /></summary>
                <p>{q.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="contacto" className="contacto">
        <div className="contenedor">
          <h2>¿Te apetece venir? Escríbenos.</h2>
          <p className="contacto-sub">Lo más rápido es WhatsApp. También puedes llamarnos.</p>

          <div className="contacto-grid">
            <a className="contacto-principal" href={LINK_WHATSAPP} target="_blank" rel="noreferrer">
              <Icono nombre="whatsapp" size={34} />
              <span>
                <strong>WhatsApp</strong>
                <span>{NEGOCIO.whatsappVisible}</span>
              </span>
            </a>
            <div className="contacto-lista">
              {NEGOCIO.telefonos.map((t) => (
                <a key={t} href={`tel:${t.replace(/[^\d+]/g, '')}`}>
                  <Icono nombre="telefono" size={22} /> {t}
                </a>
              ))}
              <a href={`https://instagram.com/${NEGOCIO.instagram}`} target="_blank" rel="noreferrer">
                <Icono nombre="instagram" size={22} /> @{NEGOCIO.instagram}
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="pie">
        <div className="contenedor pie-in">
          <div>
            <span className="marca marca-pie">
              <span className="marca-logo"><Icono nombre="tijeras" size={20} /></span>
              <span className="marca-nombre">{NEGOCIO.nombre}</span>
            </span>
            <p>Tu belleza, nuestra pasión.</p>
          </div>
          <nav aria-label="Pie de página">
            <a href="#citas">Reservar cita</a>
            <a href="#servicios">Servicios</a>
            <a href="#primera-visita">Tu primera visita</a>
            <a href="#productos">Productos</a>
            <a href="#horarios">Horarios</a>
            <a href="#contacto">Contacto</a>
          </nav>
          <p className="copy">© {new Date().getFullYear()} {NEGOCIO.nombre} Peluquería y Estética</p>
        </div>
      </footer>

      <a className="flotante" href={LINK_WHATSAPP} target="_blank" rel="noreferrer" aria-label="Reservar por WhatsApp">
        <Icono nombre="whatsapp" size={28} />
      </a>
    </div>
  )
}
