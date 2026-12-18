# Publicar la web y conseguir un dominio

La web es una **carpeta de archivos** (`dist`, que sale de `npm run build`). No necesita servidor propio, así que no hace falta pagar un hosting caro. Hacen falta dos cosas: **dónde alojarla** y **una dirección** (dominio). *(Precios mirados en diciembre de 2026: confírmalos al comprar.)*

> Si vas a servirla tú mismo desde un servidor con Docker y dominio propio (HTTPS automático, escalado, actualizaciones), sigue **`DESPLIEGUE.md`**.

## 1. Dónde alojarla

**Recomendado: Cloudflare Pages.** Gratis, con ancho de banda ilimitado para archivos estáticos y sin restricción de uso comercial. Incluye HTTPS automático.

Alternativas y por qué no las primeras:
- **Netlify:** también sirve y permite uso comercial, pero desde 2025 funciona por créditos y es más difícil de prever.
- **Vercel (plan gratuito):** su plan Hobby es solo para uso **no comercial**. No es adecuado para un negocio.
- **GitHub Pages:** sus condiciones no permiten usarlo para el negocio.
- **Hosting de pago español:** no hace falta para una web así.

### Pasos con Cloudflare Pages
1. Crea una cuenta gratuita en cloudflare.com.
2. Ejecuta `npm run fotos` y `npm run build`: se crea la carpeta `dist`.
3. En Cloudflare: **Workers y Pages → Crear → Pages**.
   - Forma sencilla: **subir archivos** → arrastras la carpeta `dist`.
   - Forma cómoda a largo plazo: sube el proyecto a **GitHub** (puede ser privado y gratuito) y conéctalo. Cada vez que cambies algo, se publica solo (comando de compilación `npm run build`, carpeta de salida `dist`).
4. Te da una dirección tipo `tu-proyecto.pages.dev`: ya puedes verla desde cualquier móvil.

## 2. Dominio (ejemplo: `tu-peluqueria.es`)

Un `.es` cuesta, mirado hoy:
- **OVH:** 5,99 € + IVA el primer año y 6,99 € + IVA al renovar.
- **IONOS:** 1 € + IVA el primer año, pero unos 10 € + IVA después.
- **Arsys:** unos 25 € al año (bastante más caro).

Lo importante es el **precio de renovación**, no el del primer año.

Consejos al comprarlo:
- El **titular** del dominio debe ser la persona titular del negocio o la empresa, no tú, por si algún día dejas de gestionarlo.
- Activa la **renovación automática** y apunta el correo que usaste: si caduca, se pierde la dirección.
- Activa el **bloqueo de transferencia**.

### Conectarlo a Cloudflare
1. En Cloudflare: **Añadir un sitio** → escribe tu dominio → plan **Gratis**.
2. Cloudflare te da dos *servidores de nombres*. Pégalos en el panel de donde compraste el dominio (suele tardar de minutos a unas horas).
3. En tu proyecto de Pages: **Dominios personalizados → Añadir** tu dominio.

## 3. Qué cambiar después de publicar
- **`apps-script/Codigo.gs` → `URL_WEB`**: pon la dirección real (`https://tu-dominio.es`) y publica una **nueva versión** del script. Se usa en el correo de rechazo («elegir otra hora»). Rellena también `NEGOCIO`, `TELEFONO`, `DIRECCION`, `EMAIL_AVISOS` y `URL_APP`.
- **`index.html`**: añade en `<head>` las etiquetas `og:url`, `og:image` y `canonical` con tu dirección real, y sube a `public/` una foto `og.jpg` de 1200 × 630. Así se verá una vista previa bonita al compartir el enlace.
- **QR:** apunta a `https://tu-dominio.es/#citas`. Cuando tengas la dirección, se genera e imprime.
- **Ficha de Google (Google Business Profile):** es gratuita y es lo que hace aparecer al negocio en el mapa y en las búsquedas de «peluquería cerca». Probablemente aporta más clientes que la propia web.
- **Google Search Console:** para comprobar que Google ve la web.

## 4. Cosas legales (consúltalas con una gestoría)
- Una web de negocio en España suele necesitar un **aviso legal** (titular, NIF, domicilio, contacto) y una **política de privacidad**, sobre todo porque el formulario de citas recoge datos personales.
- El **mapa de Google** y las **tipografías de Google** cargan recursos de Google y pueden requerir aviso de cookies o consentimiento. Una gestoría o un asesor de protección de datos te dirá qué es necesario en tu caso.
