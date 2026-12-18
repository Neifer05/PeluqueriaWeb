# Web de peluquería y estética con reserva de citas

Plantilla de web de una sola página para una peluquería o centro de estética. Incluye presentación, servicios, productos, horarios, ubicación, preguntas frecuentes y un calendario para solicitar cita. Las solicitudes pueden enviarse por **WhatsApp** o por **correo con Google Apps Script** (gratis), lo que permite a la peluquera confirmar o rechazar cada cita con un clic, apuntarla en Google Calendar y avisar al cliente.

> Todos los datos de negocio de este repositorio (nombre, teléfono, dirección, Instagram, dominio y URL de Apps Script) son marcadores de ejemplo. Cámbialos por los reales antes de publicar.

## Características

- Página responsive con portada animada, servicios desplegables, productos, horario, mapa y preguntas frecuentes.
- Indicador de **abierto / cerrado** calculado en hora de Madrid.
- Calendario de citas con selección de día y hora, validación del formulario y campo trampa antispam.
- **Modo WhatsApp:** sin configurar nada, el formulario abre WhatsApp con el mensaje ya escrito.
- **Modo correo (opcional):** Google Apps Script guarda la solicitud en una hoja de cálculo, avisa a la peluquera con botones de Confirmar/Rechazar y envía al cliente la confirmación, un archivo `.ics` con recordatorios y un enlace a Google Calendar.
- Accesibilidad cuidada: enlace para saltar al contenido, foco visible, textos alternativos, botones grandes y respeto por `prefers-reduced-motion`.
- SEO básico con metadatos, Open Graph y datos estructurados `HairSalon` en JSON-LD.
- Lista para publicar como archivos estáticos o con Docker (nginx + Caddy y HTTPS automático).

## Tecnologías

- [React 19](https://react.dev/) + [Vite 8](https://vite.dev/)
- CSS propio (sin frameworks)
- Google Apps Script para el sistema de citas opcional
- Docker, nginx y Caddy para el despliegue

## Estructura del proyecto

```text
.
├── apps-script/
│   ├── Codigo.gs            # Script de citas (hoja de cálculo + correo + calendario)
│   ├── appsscript.json      # Manifiesto de Apps Script
│   └── LEEME.md             # Instalación paso a paso del sistema de citas
├── public/
│   ├── _headers             # Cabeceras para Cloudflare Pages / Netlify
│   ├── favicon.svg
│   └── robots.txt
├── src/
│   ├── App.jsx              # Datos del negocio y secciones de la web
│   ├── App.css
│   ├── main.jsx
│   ├── index.css
│   ├── citas/
│   │   ├── Citas.jsx        # Calendario y formulario de reserva
│   │   ├── Citas.css
│   │   ├── configuracion.js # Ajustes de las citas
│   │   └── fechas.js        # Utilidades de fechas y archivo .ics
│   ├── fondo/               # Fotos de la portada (vacía: usa fotos de ejemplo)
│   └── productos/           # Fotos de productos (vacía: usa dibujos)
├── tools/optimizar-fotos.cjs
├── Caddyfile
├── Dockerfile
├── docker-compose.yml           # Producción con dominio + HTTPS
├── docker-compose.local.yml     # Pruebas en local o LAN
├── docker-compose.tunnel.yml    # Cloudflare Tunnel (sin IP pública)
├── docker-compose.dev.yml       # Desarrollo con recarga en caliente
├── nginx.conf
├── nginx-seguridad.conf
├── DESPLIEGUE.md            # Guía de despliegue en servidor propio
├── PUBLICAR.md              # Guía de publicación gratuita y dominio
└── .env.example
```

## Puesta en marcha

Requisitos: Node.js 20.19+ o 22 (probado con Node 22) y npm. Docker es opcional.

```bash
npm install
npm run dev
```

Abre la dirección que indique Vite (normalmente `http://localhost:5173`).

Para generar la versión de producción:

```bash
npm run build
npm run preview
```

La carpeta `dist/` contiene los archivos estáticos listos para publicar.

## Personalización

| Qué quieres cambiar | Dónde |
| --- | --- |
| Nombre, WhatsApp, teléfono, Instagram, dirección y mapa | Constante `NEGOCIO` al principio de `src/App.jsx` |
| Horario de apertura | `TURNOS` y `HORARIO_SEMANA` en `src/App.jsx` |
| Servicios, productos, pasos y preguntas frecuentes | `SERVICIOS`, `PRODUCTOS`, `PASOS` y `PREGUNTAS` en `src/App.jsx` |
| Título, descripción, Open Graph y datos para Google | `index.html` (mantén los datos sincronizados con `App.jsx`) |
| Duración de los huecos, antelación mínima, bloqueos y recordatorios | `src/citas/configuracion.js` |
| Textos y estilos del calendario de citas | `src/citas/Citas.jsx` y `src/citas/Citas.css` |
| Configuración del script de citas | `CONFIG` al principio de `apps-script/Codigo.gs` |

### Fotos

- Guarda las fotos de la portada en `src/fondo/` y las de productos en `src/productos/`.
- Después ejecuta `npm run fotos`: convierte los PNG a WebP, reduce las imágenes demasiado grandes y guarda los originales en `originales/`.
- El nombre de una foto de producto puede coincidir con un producto de `PRODUCTOS` o añadir uno nuevo con el formato `categoria__Nombre__precio.jpg` (categorías: `cabello` o `rostro`).
- Si no hay fotos, la portada usa unas fotos de ejemplo enlazadas desde Unsplash y los productos usan dibujos SVG. Sustituye esas fotos o enlaza las tuyas antes de publicar.

## Sistema de citas

### Modo WhatsApp (por defecto)

Con `VITE_ENDPOINT_CITAS` vacío, el formulario no envía datos a ningún servidor: al pulsar el botón abre WhatsApp con el mensaje de la solicitud ya redactado. No requiere cuenta de Google ni configuración adicional.

### Modo correo con Google Apps Script

1. Sigue los pasos de [`apps-script/LEEME.md`](apps-script/LEEME.md) para crear la hoja de cálculo, pegar `apps-script/Codigo.gs`, autorizar la cuenta y publicar la aplicación web.
2. Copia la URL de la aplicación web (termina en `/exec`) en un archivo `.env`:

   ```env
   VITE_ENDPOINT_CITAS=https://script.google.com/macros/s/TU_ID_DE_IMPLEMENTACION/exec
   ```

   También puedes escribirla directamente en `endpoint` dentro de `src/citas/configuracion.js`.
3. En `apps-script/Codigo.gs`, pon esa misma URL en `URL_APP`, tu dominio real en `URL_WEB` y, si quieres que los avisos lleguen a otra cuenta de Gmail, su dirección en `EMAIL_AVISOS`. Publica una **versión nueva** de la implementación existente.
4. Vuelve a construir la web (`npm run build` o `docker compose up -d --build`).

Así funciona:

- La web envía la solicitud por `POST` al Apps Script.
- La solicitud se guarda en la hoja y a la peluquera le llega un correo con el botón **Ver y responder**.
- Al confirmar, se crea el evento en Google Calendar y el cliente recibe un correo con un `.ics` con recordatorios (también puede añadirlo a Google Calendar).
- Al rechazar, el cliente recibe un correo con un enlace para elegir otra hora.
- Si el cliente no dejó correo, la página de respuesta ofrece un botón para avisarle por WhatsApp con el mensaje ya escrito.
- Una cuenta de Gmail normal permite unos 100 correos al día desde estos scripts, más que suficiente para una peluquería. El script usa `LockService` para evitar solicitudes duplicadas.

### Variables de entorno

Copia `.env.example` a `.env` y ajusta los valores:

| Variable | Uso |
| --- | --- |
| `DOMAIN` | Dominio real sin `https://` ni barra final (por ejemplo `tu-dominio.es`). Lo usa Caddy en producción. |
| `VITE_ENDPOINT_CITAS` | URL `/exec` de Apps Script. Si se deja vacía, la web usa el modo WhatsApp. Se incrusta al construir. |
| `CLOUDFLARE_TUNNEL_TOKEN` | Token del túnel, solo si usas `docker-compose.tunnel.yml`. |

El archivo `.env` no se sube al repositorio.

## Scripts de npm

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Genera la carpeta `dist/` para producción |
| `npm run preview` | Sirve localmente la carpeta `dist/` |
| `npm run lint` | Analiza el código con oxlint |
| `npm run fotos` | Optimiza las fotos de `src/fondo`, `src/productos` y `src/proyectos` |

## Docker y despliegue

### Probar en local o en la red local

```bash
docker compose -f docker-compose.local.yml up -d --build
```

Abre `http://localhost:8080` (o `http://IP-DE-TU-PC:8080` desde el móvil).

### Producción con dominio y HTTPS automático

1. Copia `.env.example` a `.env` y escribe tu dominio en `DOMAIN`.
2. Apunta el registro DNS `A` de tu dominio a la IP pública del servidor y abre los puertos 80 y 443.
3. Ejecuta:

   ```bash
   docker compose up -d --build
   ```

Caddy obtiene y renueva el certificado TLS de Let's Encrypt y pasa las peticiones a nginx. La web es estática y sin estado, por lo que puedes ejecutar varias réplicas:

```bash
docker compose up -d --scale web=3
```

Consulta [`DESPLIEGUE.md`](DESPLIEGUE.md) para DNS, actualizaciones, escalado, copias de seguridad y solución de problemas.

### Sin IP pública: Cloudflare Tunnel

Si el servidor está detrás de un router o no tiene IP fija, sigue las instrucciones de `DESPLIEGUE.md` (sección 10) y usa:

```bash
docker compose -f docker-compose.tunnel.yml up -d --build
```

### Desarrollo con Docker

```bash
docker compose -f docker-compose.dev.yml up
```

Abre `http://localhost:5173`.

### Publicación gratuita sin servidor

La web también se puede publicar como archivos estáticos en Cloudflare Pages (plan gratuito) o en cualquier hosting estático. Consulta [`PUBLICAR.md`](PUBLICAR.md) para ver los pasos, precios orientativos de dominios y qué cambiar después de publicar.

## Seguridad, privacidad y aspectos legales

- No subas `.env` ni datos personales reales al repositorio; usa `.env.example` como plantilla.
- Las fotos de clientes o del local no deben publicarse sin permiso. En esta plantilla esas carpetas están vacías a propósito.
- El formulario de citas recoge datos personales (nombre, teléfono, correo y notas). Si publicas la web para un negocio en España, añade un **aviso legal** y una **política de privacidad** y consulta con una gestoría o asesoría de protección de datos.
- El mapa de Google y las fuentes de Google cargan recursos de terceros; valora si necesitas un aviso de cookies.
- Para tareas de accesibilidad, SEO local o cambios de diseño, revisa los textos y metadatos antes de poner la web en producción.

## Créditos

- Tipografías: Fraunces y Figtree desde Google Fonts.
- Fotos de ejemplo de portada: enlaces a imágenes de Unsplash incluidos en `src/App.jsx`.
- Iconos: SVG propios incluidos en `App.jsx` y `public/favicon.svg`.
