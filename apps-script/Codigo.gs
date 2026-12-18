const CONFIG = {
  NEGOCIO: 'Tu Peluquería',
  TELEFONO: '600 00 00 00',
  DIRECCION: 'Calle de Ejemplo, 1, 28001 Madrid',
  URL_WEB: 'https://tu-dominio.es',
  EMAIL_AVISOS: '',

  URL_APP: '',
  ZONA: 'Europe/Madrid',
  DURACION_MIN: 60,
  PREFIJO_PAIS: '34',
  AVISO_CALENDARIO_MIN: 60,
  RECORDATORIOS_CLIENTE_MIN: [1440, 120],
  MAX_DIAS_ADELANTE: 70,
}

const HOJA = 'Citas'
const COLUMNAS = ['ID', 'Recibida', 'Estado', 'Fecha', 'Hora', 'Servicio', 'Nombre', 'Teléfono', 'Correo', 'Notas', 'Token', 'Resuelta', 'Evento']
const DIAS_ES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const MESES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

function doPost(e) {
  const lock = LockService.getScriptLock()
  try {
    lock.waitLock(20000)
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}')

    if (d.web) return json_({ ok: true })

    const error = validar_(d)
    if (error) return json_({ ok: false, error: error })
    if (MailApp.getRemainingDailyQuota() < 4) return json_({ ok: false, error: 'cuota' })

    const hoja = hoja_()
    const filas = leer_(hoja)
    const tel = soloDigitos_(d.telefono)
    const repetida = filas.some((f) => f.Estado === 'Pendiente' && soloDigitos_(f['Teléfono']) === tel && f.Fecha === d.fecha && f.Hora === d.hora)
    if (repetida) return json_({ ok: true, repetida: true })

    const id = Utilities.getUuid().slice(0, 8)
    const token = Utilities.getUuid().replace(/-/g, '')
    hoja.appendRow([
      id, new Date(), 'Pendiente', d.fecha, d.hora, seguro_(d.servicio), seguro_(d.nombre),
      seguro_(d.telefono), seguro_(d.correo || ''), seguro_(d.notas || ''), token, '', '',
    ])

    avisarPeluquera_({ id: id, token: token, fecha: d.fecha, hora: d.hora, servicio: d.servicio, nombre: d.nombre, telefono: d.telefono, correo: d.correo || '', notas: d.notas || '' }, filas)
    return json_({ ok: true, id: id })
  } catch (ex) {
    console.error(ex && ex.stack ? ex.stack : ex)
    return json_({ ok: false, error: 'interno' })
  } finally {
    try { lock.releaseLock() } catch (_) {  }
  }
}

function validar_(d) {
  const texto = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max
  if (!texto(d.nombre, 80) || d.nombre.trim().length < 2) return 'nombre'
  const dig = soloDigitos_(d.telefono || '')
  if (dig.length < 9 || dig.length > 15) return 'telefono'
  if (d.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo)) return 'correo'
  if (!texto(d.servicio, 100)) return 'servicio'
  if (d.notas && String(d.notas).length > 600) return 'notas'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.fecha || '') || !/^\d{2}:\d{2}$/.test(d.hora || '')) return 'fecha'
  const inicio = inicio_(d.fecha, d.hora)
  const ahora = new Date()
  if (inicio.getTime() < ahora.getTime()) return 'pasada'
  if (inicio.getTime() > ahora.getTime() + CONFIG.MAX_DIAS_ADELANTE * 86400000) return 'lejana'
  return null
}

function avisarPeluquera_(c, filasAntes) {
  const inicio = inicio_(c.fecha, c.hora)
  const cuando = cuando_(inicio)
  const base = urlBase_()
  const enlace = base ? base + '?v=' + c.id + '&t=' + c.token : ''

  const avisos = []
  const confirmadas = filasAntes.filter((f) => f.Estado === 'Confirmada' && f.Fecha === c.fecha && f.Hora === c.hora).length
  if (confirmadas) avisos.push('Ya tienes ' + (confirmadas === 1 ? 'una cita confirmada' : confirmadas + ' citas confirmadas') + ' a esa hora.')
  try {
    const fin = new Date(inicio.getTime() + CONFIG.DURACION_MIN * 60000)
    const eventos = CalendarApp.getDefaultCalendar().getEvents(inicio, fin)
    if (eventos.length) avisos.push('Tienes ' + eventos.length + ' evento(s) en tu calendario a esa hora.')
  } catch (_) {  }

  const filaDato = (k, v) => '<tr><td style="padding:6px 14px 6px 0;color:#6a5766">' + k + '</td><td style="padding:6px 0;font-weight:600">' + v + '</td></tr>'
  const aviso = avisos.length
    ? '<p style="background:#fff4d6;border:2px solid #d9a62e;padding:12px 14px;border-radius:10px;margin:0 0 18px"><b>Ojo:</b> ' + escapar_(avisos.join(' ')) + '</p>'
    : ''
  const html =
    '<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#2a1a27">' +
    '<h2 style="margin:0 0 6px;color:#34182f">Nueva solicitud de cita</h2>' +
    '<p style="margin:0 0 18px;color:#6a5766">Responde con un solo toque:</p>' + aviso +
    '<table style="border-collapse:collapse;margin-bottom:22px">' +
    filaDato('Cuándo', '<span style="font-size:18px">' + escapar_(cuando) + '</span>') +
    filaDato('Servicio', escapar_(c.servicio)) +
    filaDato('Nombre', escapar_(c.nombre)) +
    filaDato('Teléfono', '<a href="tel:' + soloDigitos_(c.telefono) + '" style="color:#34182f">' + escapar_(c.telefono) + '</a>') +
    (c.correo ? filaDato('Correo', escapar_(c.correo)) : filaDato('Correo', '<span style="color:#6a5766;font-weight:400">no ha dejado correo (avisa por WhatsApp)</span>')) +
    (c.notas ? filaDato('Notas', escapar_(c.notas)) : '') +
    '</table>' +
    (enlace
      ? '<a href="' + enlace + '" style="display:block;text-align:center;background:#1f6b41;color:#fff;text-decoration:none;font-weight:700;font-size:18px;padding:16px;border-radius:12px;margin-bottom:12px">Ver y responder</a>' +
        '<p style="font-size:13px;color:#6a5766;margin:14px 0 0">Se abrirá una página con los botones Confirmar y Rechazar. Al confirmar, la cita se apunta en tu Google Calendar y se avisa al cliente.</p>'
      : '<p style="background:#fdecea;border:2px solid #9c2f29;padding:12px 14px;border-radius:10px;color:#6b1d19"><b>Falta publicar la aplicación web</b>, por eso no hay botón para responder. En el editor de Apps Script: Implementar → Nueva implementación → Aplicación web. Después pega la URL en CONFIG.URL_APP.</p>') +
    '</div>'
  const texto = 'Nueva solicitud de cita\n' + cuando + '\n' + c.servicio + '\n' + c.nombre + ' · ' + c.telefono + (c.correo ? ' · ' + c.correo : '') + (c.notas ? '\nNotas: ' + c.notas : '') + '\n\nResponder: ' + (enlace || '(falta publicar la aplicación web)')

  const opciones = { to: destino_(), subject: 'Nueva solicitud: ' + c.nombre + ' · ' + cuando, htmlBody: html, body: texto, name: CONFIG.NEGOCIO + ' (citas web)' }
  if (c.correo) opciones.replyTo = c.correo
  MailApp.sendEmail(opciones)
}

function doGet(e) {
  const p = (e && e.parameter) || {}
  if (!p.v || !p.t) return pagina_('Citas', '<h1>Citas ' + escapar_(CONFIG.NEGOCIO) + '</h1><p>Este enlace no es válido.</p>')
  const fila = buscarFila_(p.v)
  if (!fila || fila.fila.Token !== p.t) return pagina_('Citas', '<h1>Enlace no válido</h1><p>No encontramos esa solicitud. Puede que el enlace esté incompleto.</p>')

  const f = fila.fila
  const inicio = inicio_(f.Fecha, f.Hora)
  const cuando = cuando_(inicio)
  const pendiente = f.Estado === 'Pendiente'
  const cuerpo =
    '<h1>' + (pendiente ? 'Solicitud de cita' : 'Esta cita ya está ' + escapar_(String(f.Estado).toLowerCase())) + '</h1>' +
    '<div class="tarjeta"><p class="grande">' + escapar_(cuando) + '</p>' +
    '<p><b>' + escapar_(f.Servicio) + '</b></p><p>' + escapar_(f.Nombre) + '<br><a href="tel:' + soloDigitos_(f['Teléfono']) + '">' + escapar_(f['Teléfono']) + '</a>' +
    (f.Correo ? '<br>' + escapar_(f.Correo) : '') + '</p>' + (f.Notas ? '<p class="notas">' + escapar_(f.Notas) + '</p>' : '') + '</div>' +
    '<div id="zona">' +
    (pendiente
      ? '<button class="ok" onclick="enviar(\'confirmar\')">Confirmar cita</button><button class="no" onclick="enviar(\'rechazar\')">Rechazar</button>'
      : '<a class="wa" href="' + escapar_(enlaceWhatsApp_(f, f.Estado === 'Confirmada' ? 'confirmar' : 'rechazar')) + '">Avisar por WhatsApp</a>') +
    '</div><p id="msg" class="msg"></p>' +
    '<script>var ID=' + jsSeguro_(p.v) + ',TOKEN=' + jsSeguro_(p.t) + ';' +
    'function enviar(a){var b=document.querySelectorAll("button");for(var i=0;i<b.length;i++)b[i].disabled=true;' +
    'document.getElementById("msg").textContent="Un momento…";' +
    'google.script.run.withSuccessHandler(function(r){mostrar(r)}).withFailureHandler(function(){' +
    'document.getElementById("msg").textContent="Algo ha fallado. Inténtalo de nuevo.";for(var i=0;i<b.length;i++)b[i].disabled=false})' +
    '.resolver(ID,TOKEN,a)}' +
    'function mostrar(r){document.getElementById("msg").textContent="";var z=document.getElementById("zona");' +
    'var t=r.ok?(r.estado==="Confirmada"?"✔ Cita confirmada":"Cita rechazada"):"No se ha podido completar";' +
    'var h="<h2>"+t+"</h2><p>"+r.mensaje+"</p>";' +
    'if(r.ok&&r.wa)h+="<a class=\\"wa\\" href=\\""+r.wa+"\\">Avisar por WhatsApp</a>";' +
    'z.innerHTML=h}</script>'
  return pagina_('Solicitud de cita', cuerpo)
}

function resolver(id, token, accion) {
  const lock = LockService.getScriptLock()
  try {
    lock.waitLock(20000)
  } catch (_) {
    return { ok: false, mensaje: 'Hay otra operación en curso. Inténtalo de nuevo en unos segundos.' }
  }
  try {
    const r = buscarFila_(id)
    if (!r || r.fila.Token !== token) return { ok: false, mensaje: 'Enlace no válido.' }
    const f = r.fila
    if (f.Estado !== 'Pendiente') return { ok: false, mensaje: 'Esta solicitud ya estaba ' + String(f.Estado).toLowerCase() + '.' }
    if (accion !== 'confirmar' && accion !== 'rechazar') return { ok: false, mensaje: 'Acción no válida.' }

    const inicio = inicio_(f.Fecha, f.Hora)
    const hoja = hoja_()
    const col = (n) => COLUMNAS.indexOf(n) + 1
    let correoEnviado = false

    if (accion === 'confirmar') {
      const fin = new Date(inicio.getTime() + CONFIG.DURACION_MIN * 60000)
      const ev = CalendarApp.getDefaultCalendar().createEvent(
        f.Servicio + ' · ' + f.Nombre, inicio, fin,
        { description: 'Tel: ' + f['Teléfono'] + (f.Correo ? '\nCorreo: ' + f.Correo : '') + (f.Notas ? '\nNotas: ' + f.Notas : ''), location: CONFIG.DIRECCION },
      )
      ev.removeAllReminders()
      ev.addPopupReminder(CONFIG.AVISO_CALENDARIO_MIN)
      hoja.getRange(r.numero, col('Evento')).setValue(ev.getId())
      hoja.getRange(r.numero, col('Estado')).setValue('Confirmada')
      f.Estado = 'Confirmada'
    } else {
      hoja.getRange(r.numero, col('Estado')).setValue('Rechazada')
      f.Estado = 'Rechazada'
    }
    hoja.getRange(r.numero, col('Resuelta')).setValue(new Date())

    if (f.Correo) {
      try { avisarCliente_(f, inicio, accion); correoEnviado = true } catch (ex) { console.error(ex) }
    }

    const quien = f.Correo ? (correoEnviado ? 'Le hemos enviado un correo. ' : 'No se ha podido enviar el correo. ') : 'No dejó correo. '
    return {
      ok: true, estado: f.Estado, correoEnviado: correoEnviado,
      wa: enlaceWhatsApp_(f, accion),
      mensaje: quien + 'Puedes avisarle también por WhatsApp con el botón de abajo.' + (accion === 'confirmar' ? ' La cita ya está en tu calendario.' : ''),
    }
  } finally {
    lock.releaseLock()
  }
}

function avisarCliente_(f, inicio, accion) {
  const cuando = cuando_(inicio)
  const caja = (titulo, color, cuerpo) =>
    '<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#2a1a27">' +
    '<h2 style="margin:0 0 14px;color:' + color + '">' + titulo + '</h2>' + cuerpo +
    '<p style="margin:26px 0 0;font-size:14px;color:#6a5766">' + escapar_(CONFIG.NEGOCIO) + ' · ' + escapar_(CONFIG.DIRECCION) + '<br>Tel. ' + escapar_(CONFIG.TELEFONO) + '</p></div>'

  if (accion === 'confirmar') {
    const gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Cita en ' + CONFIG.NEGOCIO) +
      '&dates=' + sello_(inicio) + '/' + sello_(new Date(inicio.getTime() + CONFIG.DURACION_MIN * 60000)) +
      '&ctz=' + encodeURIComponent(CONFIG.ZONA) + '&location=' + encodeURIComponent(CONFIG.DIRECCION) + '&details=' + encodeURIComponent(f.Servicio)
    const html = caja('¡Tu cita está confirmada!', '#1f6b41',
      '<p style="font-size:17px;margin:0 0 6px"><b>' + escapar_(cuando) + '</b></p><p style="margin:0 0 18px">' + escapar_(f.Servicio) + '</p>' +
      '<p style="margin:0 0 18px">Hola ' + escapar_(String(f.Nombre).split(' ')[0]) + ', te esperamos. Si no puedes venir o necesitas cambiar la hora, avísanos por WhatsApp o llámanos.</p>' +
      '<a href="' + gcal + '" style="display:inline-block;background:#34182f;color:#fff;text-decoration:none;font-weight:700;padding:14px 20px;border-radius:10px">Añadir a mi calendario</a>' +
      '<p style="font-size:13px;color:#6a5766;margin:14px 0 0">También va adjunto un archivo de calendario con recordatorio (1 día y 2 horas antes).</p>')
    const ics = Utilities.newBlob(crearIcs_(f, inicio), 'text/calendar', 'cita.ics')
    MailApp.sendEmail({
      to: f.Correo, subject: 'Cita confirmada: ' + cuando, htmlBody: html, name: CONFIG.NEGOCIO, replyTo: destino_(), attachments: [ics],
      body: 'Tu cita está confirmada: ' + cuando + ' (' + f.Servicio + '). ' + CONFIG.NEGOCIO + ', ' + CONFIG.DIRECCION + '. Tel. ' + CONFIG.TELEFONO,
    })
  } else {
    const web = urlWeb_()
    const html = caja('No hemos podido confirmar esa hora', '#9c2f29',
      '<p style="margin:0 0 6px">Hola ' + escapar_(String(f.Nombre).split(' ')[0]) + ', lo sentimos: no tenemos disponible <b>' + escapar_(cuando) + '</b>.</p>' +
      '<p style="margin:0 0 18px">Puedes elegir otra hora en la web o escribirnos y buscamos una que te vaya bien.</p>' +
      '<a href="' + escapar_(web) + '/#citas" style="display:inline-block;background:#34182f;color:#fff;text-decoration:none;font-weight:700;padding:14px 20px;border-radius:10px">Elegir otra hora</a>')
    MailApp.sendEmail({
      to: f.Correo, subject: 'Sobre tu solicitud de cita', htmlBody: html, name: CONFIG.NEGOCIO, replyTo: destino_(),
      body: 'No hemos podido confirmar ' + cuando + '. Elige otra hora en ' + web + '/#citas o llámanos al ' + CONFIG.TELEFONO,
    })
  }
}

function crearIcs_(f, inicio) {
  const fin = new Date(inicio.getTime() + CONFIG.DURACION_MIN * 60000)
  const alarmas = CONFIG.RECORDATORIOS_CLIENTE_MIN.map((m) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Cita en ' + CONFIG.NEGOCIO, 'TRIGGER:-PT' + m + 'M', 'END:VALARM'].join('\r\n'))
  const esc = (t) => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
  const lineas = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + CONFIG.NEGOCIO + '//Citas//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE', 'TZID:Europe/Madrid',
    'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
    'END:VTIMEZONE', 'BEGIN:VEVENT',
    'UID:' + f.ID + '@' + CONFIG.NEGOCIO.toLowerCase().replace(/\W+/g, ''),
    'DTSTAMP:' + Utilities.formatDate(new Date(), 'UTC', "yyyyMMdd'T'HHmmss'Z'"),
    'DTSTART;TZID=Europe/Madrid:' + sello_(inicio), 'DTEND;TZID=Europe/Madrid:' + sello_(fin),
    'SUMMARY:' + esc('Cita en ' + CONFIG.NEGOCIO), 'DESCRIPTION:' + esc(f.Servicio + '. Tel. ' + CONFIG.TELEFONO), 'LOCATION:' + esc(CONFIG.DIRECCION),
  ].map(plegar_)
  return lineas.concat(alarmas.map(plegar_), ['END:VEVENT', 'END:VCALENDAR']).join('\r\n')
}

function destino_() { return CONFIG.EMAIL_AVISOS || Session.getEffectiveUser().getEmail() }

function urlBase_() {
  const fija = String(CONFIG.URL_APP || '').replace(/\/+$/, '')
  if (fija) return fija
  try {
    const url = String(ScriptApp.getService().getUrl() || '').replace(/\/+$/, '')
    if (/\/exec$/.test(url)) return url
  } catch (_) {  }
  return ''
}

function urlWeb_() { return String(CONFIG.URL_WEB || '').replace(/\/+$/, '') }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON) }
function soloDigitos_(t) { return String(t || '').replace(/\D/g, '') }
function seguro_(v) { return String(v == null ? '' : v).trim().slice(0, 600) }
function escapar_(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;') }
function jsSeguro_(t) { return JSON.stringify(String(t)).replace(/</g, '\\u003c') }
function inicio_(fecha, hora) { return Utilities.parseDate(fecha + ' ' + hora, CONFIG.ZONA, 'yyyy-MM-dd HH:mm') }
function sello_(d) { return Utilities.formatDate(d, CONFIG.ZONA, "yyyyMMdd'T'HHmmss") }
function plegar_(l) { const out = []; let r = l; while (r.length > 70) { out.push(r.slice(0, 70)); r = ' ' + r.slice(70) } out.push(r); return out.join('\r\n') }

function cuando_(d) {
  const dia = DIAS_ES[Number(Utilities.formatDate(d, CONFIG.ZONA, 'u')) - 1]
  const mes = MESES_ES[Number(Utilities.formatDate(d, CONFIG.ZONA, 'M')) - 1]
  return dia + ' ' + Number(Utilities.formatDate(d, CONFIG.ZONA, 'd')) + ' de ' + mes + ', ' + Utilities.formatDate(d, CONFIG.ZONA, 'HH:mm')
}

function numeroWhatsApp_(tel) {
  let n = soloDigitos_(tel)
  if (n.indexOf('00') === 0) n = n.slice(2)
  else if (n.length === 9) n = CONFIG.PREFIJO_PAIS + n
  return n
}

function enlaceWhatsApp_(f, accion) {
  const nombre = String(f.Nombre).split(' ')[0]
  const cuando = cuando_(inicio_(f.Fecha, f.Hora))
  const msg = accion === 'confirmar'
    ? 'Hola ' + nombre + ', te confirmamos tu cita en ' + CONFIG.NEGOCIO + ': ' + cuando + ' (' + f.Servicio + '). ¡Te esperamos!'
    : 'Hola ' + nombre + ', lo sentimos: no tenemos disponible ' + cuando + '. ¿Te viene bien otra hora? Dinos cuál y lo vemos.'
  return 'https://wa.me/' + numeroWhatsApp_(f['Teléfono']) + '?text=' + encodeURIComponent(msg)
}

function hoja_() {
  const libro = SpreadsheetApp.getActiveSpreadsheet()
  let hoja = libro.getSheetByName(HOJA)
  if (!hoja) {
    hoja = libro.insertSheet(HOJA)
    hoja.getRange(1, 1, 1, COLUMNAS.length).setValues([COLUMNAS]).setFontWeight('bold')
    hoja.setFrozenRows(1)

    const filas = Math.max(hoja.getMaxRows() - 1, 1)
    hoja.getRange(2, 1, filas, COLUMNAS.length).setNumberFormat('@')
    ;[COLUMNAS.indexOf('Recibida') + 1, COLUMNAS.indexOf('Resuelta') + 1].forEach((c) => hoja.getRange(2, c, filas, 1).setNumberFormat('dd/MM/yyyy HH:mm'))
  }
  return hoja
}

function leer_(hoja) {
  const n = hoja.getLastRow()
  if (n < 2) return []
  return hoja.getRange(2, 1, n - 1, COLUMNAS.length).getValues().map((v, i) => {
    const o = { _fila: i + 2 }
    COLUMNAS.forEach((c, j) => { o[c] = v[j] })

    const zonaHoja = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone()
    if (o.Fecha instanceof Date) o.Fecha = Utilities.formatDate(o.Fecha, zonaHoja, 'yyyy-MM-dd')
    if (o.Hora instanceof Date) o.Hora = Utilities.formatDate(o.Hora, zonaHoja, 'HH:mm')
    return o
  })
}

function buscarFila_(id) {
  const fila = leer_(hoja_()).find((f) => String(f.ID) === String(id))
  return fila ? { fila: fila, numero: fila._fila } : null
}

function pagina_(titulo, cuerpo) {
  const css =
    'body{margin:0;padding:22px;font-family:Arial,sans-serif;background:#fcf8f5;color:#2a1a27;font-size:18px;line-height:1.5}' +
    'h1,h2{color:#34182f;margin:0 0 14px}.tarjeta{background:#fff;border:1px solid #e5d9d4;border-radius:14px;padding:16px 18px;margin-bottom:20px}' +
    '.tarjeta p{margin:0 0 8px}.grande{font-size:22px;font-weight:700;color:#34182f}.notas{background:#fff4d6;padding:8px 10px;border-radius:8px}' +
    'button,.wa{display:block;width:100%;box-sizing:border-box;border:0;border-radius:12px;padding:18px;margin-bottom:12px;font-size:19px;font-weight:700;color:#fff;text-align:center;text-decoration:none;cursor:pointer}' +
    '.ok{background:#1f6b41}.no{background:#9c2f29}.wa{background:#1f9d55}button:disabled{opacity:.5}.msg{color:#6a5766}a{color:#34182f}.wa{color:#fff}'
  const html = '<!doctype html><html lang="es"><head><base target="_top"><meta charset="utf-8"><style>' + css + '</style></head><body>' + cuerpo + '</body></html>'
  return HtmlService.createHtmlOutput(html).setTitle(titulo).addMetaTag('viewport', 'width=device-width, initial-scale=1')
}

function autorizar() {
  SpreadsheetApp.getActiveSpreadsheet()
  CalendarApp.getDefaultCalendar()
  MailApp.sendEmail({ to: destino_(), subject: 'Permisos concedidos', body: 'El sistema de citas de ' + CONFIG.NEGOCIO + ' ya puede enviar correos.' })
  console.log('Listo. Correos restantes hoy: ' + MailApp.getRemainingDailyQuota())
}

function probarSolicitud() {
  const manana = Utilities.formatDate(new Date(Date.now() + 86400000), CONFIG.ZONA, 'yyyy-MM-dd')
  const r = doPost({ postData: { contents: JSON.stringify({ nombre: 'Cliente de prueba', telefono: '600 11 22 33', correo: destino_(), servicio: 'Corte de cabello', notas: 'Esto es una prueba', fecha: manana, hora: '12:00' }) } })
  console.log(r.getContent())
}
