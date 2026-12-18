const fs = require('fs')
const path = require('path')
const sharp = require('sharp')

const CARPETAS = [
  { ruta: 'src/fondo', anchoMax: 1000 },
  { ruta: 'src/proyectos', anchoMax: 1400 },
  { ruta: 'src/productos', anchoMax: 900 },
]
const EXT = ['.jpg', '.jpeg', '.png', '.webp']
const PESO_OK = 300 * 1024
const kb = (n) => `${Math.round(n / 1024)} KB`
const sinExt = (f) => f.slice(0, f.length - path.extname(f).length)

function buscarOriginal(dirOriginales, nombre) {
  if (!fs.existsSync(dirOriginales)) return null
  const hallado = fs.readdirSync(dirOriginales).find((f) => sinExt(f).toLowerCase() === sinExt(nombre).toLowerCase() && EXT.includes(path.extname(f).toLowerCase()))
  return hallado ? path.join(dirOriginales, hallado) : null
}

async function main() {
  let total = 0
  for (const { ruta, anchoMax } of CARPETAS) {
    if (!fs.existsSync(ruta)) continue
    const dirOriginales = path.join('originales', ruta.replace(/^src[\\/]/, ''))
    const archivos = fs.readdirSync(ruta).filter((f) => EXT.includes(path.extname(f).toLowerCase()))
    for (const nombre of archivos) {
      const origen = path.join(ruta, nombre)
      const ext = path.extname(nombre).toLowerCase()
      const antes = fs.statSync(origen).size
      const meta = await sharp(origen).metadata()

      const hayQueProcesar = ext === '.png' || meta.width > anchoMax || antes > PESO_OK
      if (!hayQueProcesar) { console.log(`  = ${nombre}  (ya está bien: ${meta.width}px, ${kb(antes)})`); continue }

      let fuente = buscarOriginal(dirOriginales, nombre)
      if (!fuente) {
        fuente = path.join(dirOriginales, nombre)
        fs.mkdirSync(dirOriginales, { recursive: true })
        fs.copyFileSync(origen, fuente)
      }

      let tuberia = sharp(fuente).rotate().resize({ width: anchoMax, withoutEnlargement: true })
      const esJpg = ext === '.jpg' || ext === '.jpeg'
      tuberia = esJpg ? tuberia.jpeg({ quality: 80, mozjpeg: true }) : tuberia.webp({ quality: 82 })
      const destino = esJpg ? origen : path.join(ruta, sinExt(nombre) + '.webp')

      const datos = await tuberia.toBuffer()
      fs.writeFileSync(destino, datos)
      if (destino !== origen) fs.unlinkSync(origen)
      total += antes - datos.length
      console.log(`  ✓ ${nombre}  →  ${path.basename(destino)}   ${kb(antes)} → ${kb(datos.length)}${fuente !== origen && buscarOriginal(dirOriginales, nombre) ? '  (desde la original)' : ''}`)
    }
  }
  console.log(`\nListo. Ahorro total: ${kb(total)}. Las originales están en la carpeta "originales".`)
}

main().catch((e) => { console.error('Error:', e.message); process.exit(1) })
