import { useState, useEffect, useRef, isValidElement, cloneElement } from 'react'
import './Citas.css'
import { CITAS } from './configuracion'
import {
  ahoraMadrid, sumarDias, diaSemana, formatear, horaTxt,
  iniciosDelDia, estaBloqueado, crearICS, descargarICS, enlaceGoogleCalendar,
} from './fechas'

const SIN_CLARO = 'No lo tengo claro, necesito consejo'
const ABREV = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const DIAS_POR_PAGINA = 6
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const telHref = (t) => `tel:${t.replace(/[^\d+]/g, '')}`

const Flecha = ({ d }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)

function useMovil(consulta = '(max-width: 640px)') {
  const [movil, setMovil] = useState(() => typeof window !== 'undefined' && window.matchMedia(consulta).matches)
  useEffect(() => {
    const mq = window.matchMedia(consulta)
    const f = () => setMovil(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [consulta])
  return movil
}

function validar(v) {
  const e = {}
  if (v.nombre.trim().length < 2) e.nombre = 'Escribe tu nombre.'
  if (v.telefono.replace(/\D/g, '').length < 9) e.telefono = 'Escribe un teléfono válido, con al menos 9 cifras.'
  if (v.correo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.correo.trim())) e.correo = 'Revisa el correo: parece incompleto.'
  if (!v.servicio) e.servicio = 'Elige un servicio.'
  if (!v.acepto) e.acepto = 'Necesitamos que aceptes para poder gestionar tu cita.'
  return e
}

export default function Citas({ negocio, horario, servicios }) {
  const [ahora, setAhora] = useState(ahoraMadrid)
  const [pagina, setPagina] = useState(0)
  const [diaSel, setDiaSel] = useState(null)
  const [elegido, setElegido] = useState(null)
  const [copiado, setCopiado] = useState(false)
  const movil = useMovil()

  useEffect(() => {
    const id = setInterval(() => setAhora(ahoraMadrid()), 60000)
    return () => clearInterval(id)
  }, [])

  const paso = CITAS.huecoMinutos
  const iniciosDe = (iso) => iniciosDelDia(horario[diaSemana(iso)], paso)

  const restante = (iso, inicio, ref = ahora) => (iso === ref.iso ? inicio - ref.minutos : Infinity)
  const hayHueco = (iso, inicio) => {
    if (iso < ahora.iso) return false
    if (restante(iso, inicio) <= CITAS.minimoMinutos) return false
    return !estaBloqueado(CITAS.bloqueos, iso, inicio, paso)
  }
  const quedaPoco = (iso, inicio) => restante(iso, inicio) < CITAS.avisoMinutos
  const tieneHueco = (iso) => iniciosDe(iso).some((t) => hayHueco(iso, t))

  const abrir = (sel) => setElegido({ ...sel, restante: restante(sel.iso, sel.inicio, ahoraMadrid()) })
  const sigueLibre = (sel) => restante(sel.iso, sel.inicio, ahoraMadrid()) > CITAS.minimoMinutos

  const lista = (() => {
    const out = []
    const limite = sumarDias(ahora.iso, CITAS.semanasVisibles * 7)
    for (let iso = ahora.iso; iso < limite; iso = sumarDias(iso, 1)) if (horario[diaSemana(iso)]) out.push(iso)
    const primero = out.findIndex(tieneHueco)
    return primero > 0 ? out.slice(primero) : out
  })()

  const paginas = Math.max(1, Math.ceil(lista.length / DIAS_POR_PAGINA))
  const pag = Math.min(pagina, paginas - 1)
  const dias = lista.slice(pag * DIAS_POR_PAGINA, (pag + 1) * DIAS_POR_PAGINA)
  const diaActivo = dias.includes(diaSel) ? diaSel : (dias.find(tieneHueco) ?? dias[0])

  const etiquetaDia = (iso) => (iso === ahora.iso ? 'Hoy' : iso === sumarDias(ahora.iso, 1) ? 'Mañana' : null)
  const largo = (iso) => mayus(formatear(iso, { weekday: 'long', day: 'numeric', month: 'long' }))
  const rango = dias.length ? `${largo(dias[0])} al ${formatear(dias[dias.length - 1], { weekday: 'long', day: 'numeric', month: 'long' })}` : ''

  const compartir = async () => {
    const url = `${window.location.origin}${window.location.pathname}#citas`
    try {
      if (navigator.share) await navigator.share({ title: `Pide cita en ${negocio.nombre}`, url })
      else { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2200) }
    } catch {  }
  }

  return (
    <section id="citas" className="seccion citas">
      <div className="contenedor">
        <div className="encabezado citas-enc">
          <div>
            <h2>Reserva tu cita</h2>
            <p>Elige el día y la hora que prefieres y déjanos tus datos. Te confirmamos la cita por WhatsApp o teléfono.</p>
          </div>
          <button type="button" className="citas-compartir" onClick={compartir}>
            {copiado ? 'Enlace copiado' : 'Compartir enlace'}
          </button>
        </div>

        <ol className="citas-pasos">
          <li><span>1</span> Elige el día y la hora</li>
          <li><span>2</span> Rellena tus datos</li>
          <li><span>3</span> Te confirmamos la cita</li>
        </ol>

        <div className="cal">
          <div className="cal-barra">
            <button type="button" className="cal-nav" onClick={() => setPagina(pag - 1)} disabled={pag === 0}>
              <Flecha d="M15 5l-7 7 7 7" /> Días anteriores
            </button>
            <h3 aria-live="polite">{pag === 0 ? 'Próximos días' : 'Más días'}<small>{rango}</small></h3>
            <button type="button" className="cal-nav" onClick={() => setPagina(pag + 1)} disabled={pag >= paginas - 1}>
              Más días <Flecha d="M9 5l7 7-7 7" />
            </button>
          </div>

          {dias.length === 0 ? (
            <p className="cal-aviso">Ahora mismo no hay días disponibles. Escríbenos por WhatsApp y lo vemos.</p>
          ) : movil ? (
            <VistaMovil
              dias={dias} diaActivo={diaActivo} setDia={setDiaSel} etiquetaDia={etiquetaDia} largo={largo}
              iniciosDe={iniciosDe} hayHueco={hayHueco} quedaPoco={quedaPoco} tieneHueco={tieneHueco} paso={paso} abrir={abrir}
            />
          ) : (
            <VistaGrande
              dias={dias} etiquetaDia={etiquetaDia} iniciosDe={iniciosDe} hayHueco={hayHueco} quedaPoco={quedaPoco}
              elegido={elegido} paso={paso} abrir={abrir}
            />
          )}

          {dias.length > 0 && !dias.some(tieneHueco) && (
            <p className="cal-aviso">No quedan horas disponibles en estos días. Prueba con «Más días» o escríbenos por WhatsApp.</p>
          )}

          <ul className="cal-leyenda">
            <li><i className="libre" /> Disponible</li>
            <li><i className="poco" /> Queda poco (menos de 1 hora)</li>
            <li><i className="no" /> No disponible</li>
          </ul>
        </div>

        <p className="citas-nota">
          La hora que elijas es tu preferencia: la confirmamos contigo. ¿Prefieres hablar con nosotras? Llámanos al{' '}
          <a href={telHref(negocio.telefonos[0])}>{negocio.telefonos[0]}</a> o escríbenos por WhatsApp.
        </p>
      </div>

      {elegido && (
        <Formulario
          key={`${elegido.iso}-${elegido.inicio}`}
          elegido={elegido} negocio={negocio} servicios={servicios} paso={paso} sigueLibre={sigueLibre}
          cerrar={() => setElegido(null)}
        />
      )}
    </section>
  )
}

function VistaGrande({ dias, etiquetaDia, iniciosDe, hayHueco, quedaPoco, elegido, paso, abrir }) {
  const porDia = Object.fromEntries(dias.map((iso) => [iso, iniciosDe(iso)]))
  const filas = [...new Set(Object.values(porDia).flat())].sort((a, b) => a - b)
  return (
    <div className="cal-scroll">
      <div className="cal-grid" style={{ '--cols': dias.length }}>
        <div className="cal-vacio" />
        {dias.map((iso) => (
          <div key={iso} className={`cal-dia ${etiquetaDia(iso) === 'Hoy' ? 'hoy' : ''}`}>
            <span>{ABREV[diaSemana(iso)]}</span>
            <strong>{formatear(iso, { day: 'numeric' })}</strong>
            <small>{formatear(iso, { month: 'short' }).replace('.', '')}</small>
            {etiquetaDia(iso) && <em>{etiquetaDia(iso)}</em>}
          </div>
        ))}
        {filas.map((t, idx) => (
          <FilaHoras
            key={t} t={t} paso={paso} dias={dias} porDia={porDia} hayHueco={hayHueco} quedaPoco={quedaPoco}
            elegido={elegido} abrir={abrir} pausa={idx > 0 && t - filas[idx - 1] > paso}
          />
        ))}
      </div>
    </div>
  )
}

function FilaHoras({ t, paso, dias, porDia, hayHueco, quedaPoco, elegido, abrir, pausa }) {
  return (
    <>
      {pausa && <div className="cal-pausa">Pausa del mediodía</div>}
      <div className="cal-hora"><b>{horaTxt(t)}</b><span> a {horaTxt(t + paso)}</span></div>
      {dias.map((iso) => {
        if (!porDia[iso].includes(t)) return <div key={iso} className="cal-celda" />
        const libre = hayHueco(iso, t)
        const poco = libre && quedaPoco(iso, t)
        const sel = elegido && elegido.iso === iso && elegido.inicio === t
        const nombre = `${formatear(iso, { weekday: 'long', day: 'numeric', month: 'long' })}, ${horaTxt(t)}`
        return (
          <div key={iso} className="cal-celda">
            <button
              type="button"
              className={`hueco ${libre ? 'libre' : 'no'} ${poco ? 'poco' : ''} ${sel ? 'elegido' : ''}`}
              disabled={!libre}
              onClick={() => abrir({ iso, inicio: t })}
              aria-label={libre ? `Elegir ${nombre}${poco ? ', queda poco para esta hora' : ''}` : `${nombre}, no disponible`}
              aria-pressed={sel}
            >
              {libre ? horaTxt(t) : ''}
            </button>
          </div>
        )
      })}
    </>
  )
}

function VistaMovil({ dias, diaActivo, setDia, etiquetaDia, largo, iniciosDe, hayHueco, quedaPoco, tieneHueco, paso, abrir }) {
  const inicios = iniciosDe(diaActivo)
  return (
    <div className="m">
      <div className="m-dias" role="group" aria-label="Elige el día">
        {dias.map((iso) => {
          const hay = tieneHueco(iso)
          return (
            <button
              type="button" key={iso} disabled={!hay} aria-pressed={iso === diaActivo}
              className={`m-dia ${iso === diaActivo ? 'activo' : ''}`} onClick={() => setDia(iso)}
              aria-label={`${largo(iso)}${hay ? '' : ', sin horas disponibles'}`}
            >
              <span>{ABREV[diaSemana(iso)]}</span>
              <strong>{formatear(iso, { day: 'numeric' })}</strong>
              <small>{!hay ? 'Sin horas' : etiquetaDia(iso) || formatear(iso, { month: 'short' }).replace('.', '')}</small>
            </button>
          )
        })}
      </div>

      <h4 className="m-titulo">Horas para el {formatear(diaActivo, { weekday: 'long', day: 'numeric', month: 'long' })}</h4>
      <div className="m-horas">
        {inicios.map((t, i) => {
          const libre = hayHueco(diaActivo, t)
          const poco = libre && quedaPoco(diaActivo, t)
          return (
            <span key={t} className="m-celda">
              {i > 0 && t - inicios[i - 1] > paso && <span className="m-pausa">Pausa del mediodía</span>}
              <button
                type="button" disabled={!libre} className={`m-hora ${poco ? 'poco' : ''}`}
                onClick={() => abrir({ iso: diaActivo, inicio: t })}
                aria-label={`${horaTxt(t)} a ${horaTxt(t + paso)}${poco ? ', queda poco para esta hora' : ''}${libre ? '' : ', no disponible'}`}
              >
                <b>{horaTxt(t)}</b>
                <span>a {horaTxt(t + paso)}</span>
                {!libre && <small>No disponible</small>}
                {poco && <small>Queda poco</small>}
              </button>
            </span>
          )
        })}
      </div>
    </div>
  )
}

function Formulario({ elegido, negocio, servicios, paso, sigueLibre, cerrar }) {
  const [v, setV] = useState({ nombre: '', telefono: '', correo: '', servicio: '', notas: '', acepto: false, web: '' })
  const [errores, setErrores] = useState({})
  const [fase, setFase] = useState('editando')
  const caja = useRef(null)
  const primero = useRef(null)
  const titulo = useRef(null)
  const cerrarRef = useRef(cerrar)
  cerrarRef.current = cerrar

  const cuando = `${formatear(elegido.iso, { weekday: 'long', day: 'numeric', month: 'long' })}, ${horaTxt(elegido.inicio)}`
  const cuandoCorto = `${formatear(elegido.iso, { weekday: 'long' })} • ${horaTxt(elegido.inicio)}`
  const opciones = [...servicios.map((s) => s.titulo), SIN_CLARO]
  const usaCorreo = Boolean(CITAS.endpoint)

  useEffect(() => {
    const previo = document.activeElement
    primero.current?.focus()
    const tecla = (e) => {
      if (e.key === 'Escape') { cerrarRef.current(); return }
      if (e.key !== 'Tab' || !caja.current) return
      const f = [...caja.current.querySelectorAll('a[href], button:not([disabled]), input, select, textarea')].filter((el) => el.offsetParent !== null)
      if (!f.length) return
      const a = f[0], z = f[f.length - 1]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', tecla)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', tecla)
      document.body.style.overflow = overflow
      previo?.focus?.()
    }
  }, [])

  useEffect(() => { if (fase === 'enviado') titulo.current?.focus() }, [fase])

  const cambiar = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setV((x) => ({ ...x, [campo]: valor }))
    if (errores[campo]) setErrores((x) => ({ ...x, [campo]: undefined }))
  }

  const mensajeWA = () =>
    [
      `Hola ${negocio.nombre}, quiero solicitar una cita:`,
      `Día y hora: ${cuando}`,
      `Servicio: ${v.servicio}`,
      `Nombre: ${v.nombre.trim()}`,
      `Teléfono: ${v.telefono.trim()}`,
      v.correo.trim() && `Correo: ${v.correo.trim()}`,
      v.notas.trim() && `Notas: ${v.notas.trim()}`,
    ].filter(Boolean).join('\n')

  const linkWA = () => `https://wa.me/${String(negocio.whatsapp).replace(/\D/g, '')}?text=${encodeURIComponent(mensajeWA())}`

  const enviar = async (e) => {
    e.preventDefault()
    const errs = validar(v)
    setErrores(errs)
    const campos = [['nombre', 'c-nombre'], ['telefono', 'c-tel'], ['correo', 'c-correo'], ['servicio', 'c-servicio'], ['acepto', 'c-acepto']]
    const primerError = campos.find(([k]) => errs[k])
    if (primerError) { document.getElementById(primerError[1])?.focus(); return }
    if (!sigueLibre(elegido)) { setFase('caducada'); return }

    if (!usaCorreo) {
      window.open(linkWA(), '_blank', 'noopener')
      setFase('enviado')
      return
    }
    setFase('enviando')
    try {

      const r = await fetch(CITAS.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          fecha: elegido.iso, hora: horaTxt(elegido.inicio), servicio: v.servicio, nombre: v.nombre.trim(),
          telefono: v.telefono.trim(), correo: v.correo.trim(), notas: v.notas.trim(), web: v.web,
        }),
      })
      const datos = await r.json()
      if (!datos.ok) {
        if (datos.error === 'pasada' || datos.error === 'lejana' || datos.error === 'fecha') { setFase('caducada'); return }
        throw new Error(datos.error || 'fallo')
      }
      setFase('enviado')
    } catch {
      setFase('error')
    }
  }

  const evento = {
    iso: elegido.iso, inicio: elegido.inicio, duracion: paso,
    titulo: `Cita en ${negocio.nombre}`,
    descripcion: `Servicio: ${v.servicio}.\nLa cita queda sujeta a confirmación. Si te proponemos otra hora, actualiza este evento.\nTeléfono: ${negocio.telefonos[0]}`,
    lugar: negocio.direccion.join(', '),
  }
  const guardarEnCalendario = () => descargarICS(crearICS({ ...evento, avisos: CITAS.recordatorios }), 'cita-peluqueria.ics')

  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && cerrar()}>
      <div className="modal-caja" role="dialog" aria-modal="true" aria-labelledby="modal-titulo" ref={caja}>
        <header className="modal-cab">
          <h3 id="modal-titulo" tabIndex={-1} ref={titulo}>{fase === 'enviado' ? 'Solicitud enviada' : 'Nueva cita'}</h3>
          {fase !== 'enviado' && <span>{cuandoCorto}</span>}
          <button type="button" className="modal-cerrar" onClick={cerrar} aria-label="Cerrar ventana">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>

        {fase === 'enviado' ? (
          <div className="modal-cuerpo enviado">
            <div className="enviado-icono" aria-hidden="true">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </div>
            <p className="enviado-titulo">{v.nombre.trim().split(' ')[0]}, hemos recibido tu solicitud.</p>
            <dl className="resumen">
              <div><dt>Hora elegida</dt><dd>{cuando}</dd></div>
              <div><dt>Servicio</dt><dd>{v.servicio}</dd></div>
            </dl>
            <p className="aviso-pendiente">
              <strong>Todavía no es una cita confirmada.</strong>{' '}
              {usaCorreo
                ? (v.correo.trim()
                    ? `Cuando la confirmemos te avisaremos por correo a ${v.correo.trim()}. Si no lo ves, mira la carpeta de spam.`
                    : `Cuando la confirmemos te avisaremos por WhatsApp o por teléfono al ${v.telefono.trim()}.`)
                : 'Te responderemos por WhatsApp o teléfono para confirmarla o proponerte otra hora. Si no se te ha abierto WhatsApp, pulsa el botón de abajo para enviarnos el mensaje.'}
            </p>
            {usaCorreo ? (
              <div className="botones-modal vertical">
                <button type="button" className="boton boton-oscuro" onClick={cerrar}>Entendido</button>
                <a className="enlace-suave" href={linkWA()} target="_blank" rel="noreferrer">¿Es urgente? Escríbenos por WhatsApp</a>
              </div>
            ) : (
              <>
                <div className="botones-modal vertical">
                  <button type="button" className="boton boton-oscuro" onClick={guardarEnCalendario}>Añadir a mi calendario con recordatorio</button>
                  <a className="boton boton-verde" href={linkWA()} target="_blank" rel="noreferrer">Abrir WhatsApp</a>
                  <a className="enlace-suave" href={enlaceGoogleCalendar(evento)} target="_blank" rel="noreferrer">Añadir a Google Calendar</a>
                  <button type="button" className="enlace-suave" onClick={cerrar}>Cerrar</button>
                </div>
                <p className="nota-chica">El recordatorio te avisará 1 día y 2 horas antes. Si cambiamos la hora, actualiza el evento en tu calendario.</p>
              </>
            )}
          </div>
        ) : (
          <form className="modal-cuerpo" onSubmit={enviar} noValidate>
            {elegido.restante < CITAS.avisoMinutos && (
              <p className="aviso-poco" role="status">
                <strong>Queda poco para esta hora</strong> (faltan {elegido.restante} minutos). Puede que no lleguemos a confirmártela a tiempo; si es urgente, <a href={telHref(negocio.telefonos[0])}>llámanos</a>.
              </p>
            )}
            <p className="nota-form">Todos los campos son obligatorios, salvo los marcados como opcionales.</p>

            <Campo id="c-nombre" etiqueta="Nombre" error={errores.nombre}>
              <input ref={primero} id="c-nombre" type="text" value={v.nombre} onChange={cambiar('nombre')} placeholder="Ej. Ana García" autoComplete="name" aria-invalid={!!errores.nombre} />
            </Campo>
            <Campo id="c-tel" etiqueta="Teléfono" error={errores.telefono}>
              <input id="c-tel" type="tel" inputMode="tel" value={v.telefono} onChange={cambiar('telefono')} placeholder="Ej. 600 00 00 00" autoComplete="tel" aria-invalid={!!errores.telefono} />
            </Campo>
            <Campo id="c-correo" etiqueta={<>Correo <em>({usaCorreo ? 'recomendado' : 'opcional'})</em></>} error={errores.correo}
              ayuda={usaCorreo ? 'Si lo dejas, te avisamos por correo en cuanto confirmemos tu cita.' : undefined}>
              <input id="c-correo" type="email" inputMode="email" value={v.correo} onChange={cambiar('correo')} placeholder="Ej. correo@gmail.com" autoComplete="email" aria-invalid={!!errores.correo} />
            </Campo>
            <Campo id="c-servicio" etiqueta="Servicio" error={errores.servicio}>
              <select id="c-servicio" value={v.servicio} onChange={cambiar('servicio')} aria-invalid={!!errores.servicio}>
                <option value="">Elige un servicio</option>
                {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </Campo>
            <Campo id="c-notas" etiqueta={<>¿Algo que debamos saber? <em>(opcional)</em></>}>
              <textarea id="c-notas" rows="2" value={v.notas} onChange={cambiar('notas')} placeholder="Ej. es mi primera vez, tengo el pelo teñido…" />
            </Campo>

            <div className="trampa" aria-hidden="true">
              <label>Web <input type="text" name="web" tabIndex={-1} autoComplete="off" value={v.web} onChange={cambiar('web')} /></label>
            </div>

            <div>
              <label className="acepto" htmlFor="c-acepto">
                <input id="c-acepto" type="checkbox" checked={v.acepto} onChange={cambiar('acepto')} aria-invalid={!!errores.acepto} aria-describedby={errores.acepto ? 'c-acepto-err' : undefined} />
                <span>Acepto que {negocio.nombre} use mis datos solo para gestionar mi cita y avisarme.</span>
              </label>
              {errores.acepto && <p id="c-acepto-err" className="error" role="alert">{errores.acepto}</p>}
            </div>

            {fase === 'caducada' && (
              <p className="error caja-error" role="alert">Esa hora ya no está disponible porque queda muy poco. Cierra esta ventana y elige otra.</p>
            )}
            {fase === 'error' && (
              <p className="error caja-error" role="alert">
                No hemos podido enviar la solicitud. Inténtalo de nuevo o envíala por <a href={linkWA()} target="_blank" rel="noreferrer">WhatsApp</a>.
              </p>
            )}

            <div className="botones-modal">
              <a className="boton boton-suave" href={telHref(negocio.telefonos[0])}>Llamar directamente</a>
              <button type="submit" className="boton boton-verde" disabled={fase === 'enviando'}>
                {fase === 'enviando' ? 'Enviando…' : usaCorreo ? 'Solicitar cita' : 'Enviar por WhatsApp'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function Campo({ id, etiqueta, error, ayuda, children }) {
  const describe = [error ? `${id}-err` : null, ayuda ? `${id}-ayuda` : null].filter(Boolean).join(' ') || undefined
  const hijo = isValidElement(children) ? cloneElement(children, { 'aria-describedby': describe }) : children
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      {hijo}
      {ayuda && <p id={`${id}-ayuda`} className="ayuda">{ayuda}</p>}
      {error && <p id={`${id}-err`} className="error" role="alert">{error}</p>}
    </div>
  )
}
