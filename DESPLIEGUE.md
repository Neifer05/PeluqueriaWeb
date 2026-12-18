# Servir la web en tu propio servidor con dominio (Docker + HTTPS)

Esta guía sirve para tener la web en un servidor tuyo (VPS, mini PC, ordenador siempre encendido) con tu dominio, HTTPS automático, buena caché y posibilidad de escalar.
Para la opción gratuita sin servidor, ver `PUBLICAR.md` (Cloudflare Pages).

## Cómo queda montado

```
Navegador / móvil
   │  https://tu-dominio.es  (puertos 80 y 443)
   ▼
Caddy (HTTPS automático con Let's Encrypt, HTTP → HTTPS, HSTS)
   │  http://web:80  (red interna de Docker)
   ▼
nginx (archivos estáticos de dist/, gzip, caché, cabeceras de seguridad, /healthz)
   │
   │  (solo al reservar cita) fetch → Apps Script de Google (doPost / doGet)
   ▼
Google Apps Script → hoja de Google + correo a la peluquera + Google Calendar
```

- La web es estática: escala horizontalmente sin estado (`--scale web=N`).
- El sistema de citas sigue en Google Apps Script (gratis). Ahí están los límites reales de volumen, no en la web.

## 1. Lo que necesitas
- Un servidor con Docker y Docker Compose (por ejemplo, un VPS de 2 GB: OVHcloud, Hetzner, Netcup, DigitalOcean…).
- Un dominio comprado (ver `PUBLICAR.md`).
- Puertos **80** y **443** abiertos en el firewall del proveedor y del sistema.
- El proyecto en el servidor (`git clone` o copiar la carpeta del proyecto).

## 2. Apuntar el dominio al servidor (DNS)
En el panel DNS de tu dominio:
- Registro **A** para `@` (el dominio sin www) → IP pública del servidor.
- Si quieres usar `www`, crea otro registro **A** (o un CNAME) apuntando a la misma IP y añade a `Caddyfile` un bloque para redirigirlo al dominio principal:

  ```caddyfile
  www.{$DOMAIN} {
  	redir https://{$DOMAIN}{uri} permanent
  }
  ```

- Si usas Cloudflare con proxy naranja: primero ponlo en «Solo DNS» (nube gris) hasta que Caddy obtenga el certificado; después puedes activar el proxy con SSL/TLS en **Completo (estricto)**.

Espera a que el DNS se propague (de minutos a unas horas). Comprueba con `nslookup tu-dominio.es`.

## 3. Configurar el proyecto
```bash
cd peluqueria
cp .env.example .env
```

Edita `.env`:
- `DOMAIN=tu-dominio.es` (sin `https://` y sin barra final).
- `VITE_ENDPOINT_CITAS=`: déjalo vacío para usar el modo WhatsApp, o pega la URL `/exec` de tu aplicación web de Apps Script si quieres activar el modo correo.

El archivo `.env` no entra en la imagen de Docker (está en `.dockerignore`).

## 4. Actualizar Apps Script para el dominio
Los botones de los correos usan `URL_APP` (el enlace «Elegir otra hora» usa `URL_WEB`):
- En `apps-script/Codigo.gs` cambia `NEGOCIO`, `TELEFONO`, `DIRECCION`, `URL_WEB` (`https://tu-dominio.es`) y `EMAIL_AVISOS` (opcional).
- Comprueba que `URL_APP` es la misma URL `/exec` que usa la web (la de `VITE_ENDPOINT_CITAS` o `src/citas/configuracion.js`). Debe ser una implementación existente; si creas una nueva, actualiza las dos.
- Pega el código actualizado en el editor de Apps Script (sustituyendo todo lo anterior) y guarda.
- **Implementar → Gestionar implementaciones → ✏ (en la implementación cuya URL coincide con la que usa la web) → Versión: «Versión nueva» → Implementar.** No crees una implementación nueva: así la URL `/exec` no cambia.
- Si editas el código y no publicas una versión nueva, lo que atiende internet sigue siendo la versión antigua.
- Comprueba abriendo `https://script.google.com/macros/s/TU_ID/exec` en el navegador: debe decir «Este enlace no es válido» (eso significa que `doGet` ya existe). Los correos antiguos llevan la URL antigua; prueba con una reserva nueva.

## 5. Arrancar
```bash
docker compose up -d --build
docker compose ps
docker compose logs -f caddy
```

La primera vez Caddy pide el certificado a Let's Encrypt y tarda unos segundos. Abre `https://tu-dominio.es` y comprueba que sale el candado y que la web se ve igual que en local.

Comprueba el healthcheck y las cabeceras:
```bash
curl -I https://tu-dominio.es
curl https://tu-dominio.es/healthz
```

## 6. Después de publicar
- `index.html`: añade en `<head>` las etiquetas `og:url`, `og:image` y `canonical` con tu dominio real, y sube `public/og.jpg` (1200×630).
- Genera el QR hacia `https://tu-dominio.es/#citas`.
- Sigue los consejos de SEO y legales de `PUBLICAR.md` (ficha de Google, Search Console, aviso legal y privacidad).

## 7. Actualizar la web más adelante
```bash
git pull            # o edita los archivos a mano
docker compose up -d --build
```

Los archivos de `/assets` llevan un código en el nombre y se cachean un año; `index.html` se pide siempre, así que los cambios se ven al momento. Si usas git, para volver atrás: `git checkout <commit-anterior>` y `docker compose up -d --build`.

## 8. Escalar y rendimiento
La web es estática y no guarda estado, así que:
- **Más réplicas** en el mismo servidor:
  ```bash
  docker compose up -d --scale web=3
  ```
  Caddy reparte las peticiones entre las réplicas (descubre sus IPs por el DNS interno de Docker) y espera a que estén sanas antes de mandar tráfico (`depends_on: condition: service_healthy`). Con `--scale` no definas `container_name` ni `ports` fijos en `web` (ya no los tiene).
- **Caché global (CDN)**: pon Cloudflare delante (proxy naranja) con SSL/TLS **Completo (estricto)**. Los archivos con hash se sirven desde el borde y apenas tocan tu servidor. Para crecer más, añade más servidores detrás de un balanceador (o pasa a Swarm/Kubernetes) sin cambiar la imagen.
- **Límites reales**: quien puede quedarse corto es Google Apps Script, no la web:
  - ~100 correos/día en una cuenta de Gmail normal (más en Google Workspace).
  - El script usa un bloqueo (`LockService`) para evitar solicitudes duplicadas; para una peluquería va sobrado, pero no está pensado para miles de reservas por minuto.
  - Si algún día el negocio crece mucho, se cambia solo `VITE_ENDPOINT_CITAS` por la URL de un backend propio (misma API `POST` JSON); la web no se toca.
- **Recursos del contenedor** (opcional, si compartes servidor): límites de CPU/memoria en compose (por ejemplo `mem_limit: 128m` para `web`). nginx con esta web consume muy poco.

## 9. Copias de seguridad
- Los datos de citas están en la **hoja de Google** y en el **Google Calendar** de la peluquera; no están en el servidor. Descarga de vez en cuando la hoja en Excel/CSV.
- El certificado y su configuración viven en los volúmenes `caddy_data` y `caddy_config` (sobreviven a actualizaciones). En un servidor nuevo Caddy pide un certificado nuevo automáticamente.
- No subas `.env` a git.

## 10. Si el servidor no tiene IP pública (casa, detrás del router)
Usa **Cloudflare Tunnel** en lugar de Caddy:
1. En Cloudflare Zero Trust → Networks → Tunnels → Create a tunnel (cloudflared).
2. Public Hostname: tu dominio → Service: `http://web:80`.
3. Copia el token en `.env`: `CLOUDFLARE_TUNNEL_TOKEN=...`.
4. ```bash
   docker compose -f docker-compose.tunnel.yml up -d --build
   ```

No hace falta abrir puertos en el router ni gestionar certificados; el DNS del dominio debe estar en Cloudflare. Caddy no se usa en este modo.

## 11. Problemas típicos
| Síntoma | Causa probable |
| --- | --- |
| Caddy no consigue el certificado | El DNS aún no apunta al servidor o los puertos 80/443 están cerrados en el firewall del proveedor. Caddy usa el puerto 80 para el desafío HTTP-01. |
| El botón del correo dice «No se encontró la función ... doGet» | El correo lleva la URL de una implementación antigua: publica una **versión nueva** en Apps Script (paso 4) y prueba con una reserva nueva. |
| La web solo abre WhatsApp en vez de enviar correo | `VITE_ENDPOINT_CITAS` está vacío o mal escrito: define la URL `/exec` en `.env` (o en `src/citas/configuracion.js`) y reconstruye. |
| Error 502 de Caddy | El contenedor `web` no está sano: `docker compose ps` y `docker compose logs web`. |
| `docker compose up` se queja de `DOMAIN` | Falta `.env`: `cp .env.example .env` y pon tu dominio. |
| Los cambios no se ven | Reconstruye (`docker compose up -d --build`) y fuerza recarga en el navegador; `index.html` no se cachea. |
| Quieres probar en tu red sin dominio | Usa `docker compose -f docker-compose.local.yml up -d --build` y abre `http://IP-DEL-PC:8080`. |
