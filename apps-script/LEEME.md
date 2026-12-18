# Sistema de citas con Gmail (gratis)

## Cómo funciona

1. El cliente elige día y hora en la web y rellena el formulario.
2. La solicitud se guarda en una **hoja de Google** y a la persona responsable del negocio (la peluquera) le llega un **correo** con el botón *Ver y responder*.
3. Al abrirlo ve los datos y pulsa **Confirmar cita** o **Rechazar**.
4. **Si confirma:** la cita se apunta sola en su **Google Calendar** (con aviso en el móvil) y, si el cliente dejó correo, recibe un correo de confirmación con un archivo de calendario con recordatorio (1 día y 2 horas antes).
5. **Si rechaza:** el cliente recibe un correo con un enlace para elegir otra hora.
6. Si el cliente **no dejó correo**, al responder aparece un botón **Avisar por WhatsApp**: abre su WhatsApp con el mensaje ya escrito y el número del cliente; solo tiene que enviarlo.

No cuesta nada. No hay que registrar ningún número de WhatsApp.

---

## Puesta en marcha (unos 15 minutos)

Recomendado: hacerlo con la cuenta de Gmail de la persona que gestiona las citas (o una cuenta del negocio). Desde ella saldrán los correos.

### 1. Crear la hoja
- Entra en <https://sheets.google.com> y crea una hoja **en blanco**. Ponle de nombre, por ejemplo, *Citas Peluquería*.
- **No** crees tú la pestaña «Citas»: el sistema la crea solo.

### 2. Pegar el código
- En la hoja: menú **Extensiones → Apps Script**.
- Borra lo que haya en el archivo y pega **todo** el contenido de `Codigo.gs` (de esta carpeta).
- Arriba, en `CONFIG`, cambia `NEGOCIO`, `TELEFONO`, `DIRECCION`, `URL_WEB` (la dirección pública de tu web, sin barra final), `EMAIL_AVISOS` (déjalo vacío para usar el Gmail de la cuenta que instala el script) y `URL_APP` (lo rellenarás en el paso 5).
- Pulsa el icono de guardar (💾).

### 3. Dar permisos (una sola vez)
- En la barra superior, junto a *Ejecutar*, elige la función **`autorizar`** y pulsa **Ejecutar**.
- Google pedirá autorización: *Revisar permisos* → elige la cuenta.
- Saldrá un aviso de **«Google no ha verificado esta aplicación»**. Es normal, porque el programa es tuyo. Pulsa **Configuración avanzada → Ir a … (no seguro) → Permitir**.
- Te llegará un correo con el asunto *Permisos concedidos*.

### 4. Publicarlo como aplicación web
- Arriba a la derecha: **Implementar → Nueva implementación**.
- Pulsa el engranaje ⚙ y elige **Aplicación web**.
- **Ejecutar como:** *Yo*. **Quién tiene acceso:** *Cualquier usuario*.
- Pulsa **Implementar** y **copia la URL de la aplicación web** (termina en `/exec`).

### 5. Pegar esa URL en el script
- Vuelve al editor de Apps Script y rellena `URL_APP` dentro de `CONFIG` con la URL `/exec` del paso 4:
  ```js
  URL_APP: 'https://script.google.com/macros/s/TU_ID/exec',
  ```
- Debe ser la **misma URL** que uses luego en la web (paso 7). Es la dirección que llevan los botones *Ver y responder* y *Elegir otra hora* de los correos.
- Guarda (💾) y publica una **versión nueva** en ESA implementación: **Implementar → Gestionar implementaciones → ✏ (editar, en la que tiene esa URL) → Versión: «Versión nueva» → Implementar**.
- Sin publicar la versión nueva, lo que atiende internet sigue siendo el código anterior y los correos seguirán llevando la URL antigua.
- No uses `ScriptApp.getService().getUrl()` para esto: con varias implementaciones devuelve una URL antigua o `/dev` (fallo conocido de Google).

### 6. Probarlo
- Elige la función **`probarSolicitud`** y pulsa Ejecutar.
- Te llegará un correo *Nueva solicitud: Cliente de prueba…*. Ábrelo → **Ver y responder** → **Confirmar cita**.
- Comprueba que aparece el evento en Google Calendar y que te llega el correo de confirmación (el cliente de prueba eres tú).
- Después borra el evento de prueba del calendario y la fila de la hoja.

### 7. Conectar la web
- Define la misma URL en un archivo `.env` en la raíz del proyecto (así no tocas el código):
  ```env
  VITE_ENDPOINT_CITAS=https://script.google.com/macros/s/TU_ID/exec
  ```
- También puedes escribirla directamente en `endpoint` dentro de `src/citas/configuracion.js`:
  ```js
  endpoint: 'https://script.google.com/macros/s/TU_ID/exec',
  ```
- Vuelve a publicar la web (`docker compose -f docker-compose.local.yml up --build`, `docker compose up -d --build` o `npm run build`).
- Haz una solicitud de verdad desde el móvil y confírmala. Mientras `endpoint` esté vacío, el formulario solo abre WhatsApp y no envía ningún correo.

---

## Día a día (para la persona que gestiona las citas)

- Le llega un correo por cada solicitud → **Ver y responder** → **Confirmar** o **Rechazar**.
- Si el cliente no dejó correo, usa el botón verde **Avisar por WhatsApp**.
- La hoja *Citas* es el registro de todo (pendientes, confirmadas y rechazadas).
- Su agenda es **Google Calendar** (en el móvil, con la app Calendar).
- El correo avisa si ya tiene otra cita o evento a esa misma hora.

## Cambiar el código más adelante

Después de editar el código hay que publicar una **nueva versión**, o la web seguirá usando la anterior:
**Implementar → Administrar implementaciones → ✏ (editar) → Versión: Nueva versión → Implementar.**
La URL no cambia. Si en cambio creas una *Nueva implementación*, la URL **sí** cambia y hay que actualizarla en `configuracion.js` o en `VITE_ENDPOINT_CITAS`.
Los enlaces de los correos nuevos usan `URL_APP` (la misma URL `/exec` que la web). Si creas una implementación nueva (URL distinta), cambia de dominio o editas `URL_WEB`, actualiza `URL_APP`/`URL_WEB` y publica una **versión nueva**.

---

## Límites y consejos

- **Límite de correos:** una cuenta de Gmail normal puede enviar unos **100 correos al día** a través de estos scripts. Cada solicitud usa 1 correo y cada respuesta, otro. Sobra para una peluquería. Si se agotara, la web lo detecta y ofrece enviar la solicitud por WhatsApp.
- **Spam:** los primeros correos pueden caer en *Spam*. Si pasa, márcalos como *No es spam*.
- **Privacidad:** los datos de los clientes quedan en la hoja de su cuenta. No compartas la hoja. Conviene añadir una política de privacidad a la web y borrar de vez en cuando las citas antiguas.
- **Horas que no quieres ofrecer** (vacaciones, festivos…): se bloquean en `src/citas/configuracion.js` → `bloqueos`.
- **Duración de la cita en el calendario:** `DURACION_MIN` en `CONFIG` (60 minutos por defecto).

## Si algo falla

| Síntoma | Qué comprobar |
| --- | --- |
| La web dice «No hemos podido enviar la solicitud» | Que la URL de `endpoint` termina en `/exec`, que el acceso es *Cualquier usuario* y que publicaste la última versión. |
| No llega el correo a la persona responsable | Carpeta de spam. Ejecuta de nuevo `autorizar`. |
| Al cliente no le llega la confirmación | Mira su spam. Si no dejó correo, usa el botón de WhatsApp. |
| El botón del correo lleva a una página de error (`null/?v=...`) o dice «No se encontró la función de la secuencia de comandos: doGet» | La aplicación web está sirviendo una **versión antigua** del código. Guarda y publica una versión nueva: **Implementar → Gestionar implementaciones → ✏ → Versión: «Versión nueva» → Implementar** (la URL no cambia). Los correos ya enviados conservan la URL antigua: prueba con una reserva nueva. |
| El enlace del correo lleva a otra URL `/s/.../exec` distinta de la que usa la web, o a «Página no encontrada» | `URL_APP` en el código publicado es antiguo. Pon en `URL_APP` la misma URL `/exec` que usa la web y publica una versión nueva (paso 5). |
| Pide autorización otra vez | Ejecuta `autorizar` de nuevo y acepta. |
