// Gera os ícones PNG do PWA sem dependências (encoder PNG via zlib nativo).
import zlib from 'node:zlib'
import fs from 'node:fs'
import path from 'node:path'

function makeIcon(size) {
  const data = Buffer.alloc(size * size * 4)
  const set = (x, y, r, g, b) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return
    const i = (y * size + x) * 4
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255
  }
  // fundo escuro
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) set(x, y, 10, 10, 10)
  // barra + anilhas em lime (#b8ff2f = 184,255,47)
  const rect = (x0, y0, x1, y1) => {
    for (let y = Math.round(y0); y < Math.round(y1); y++)
      for (let x = Math.round(x0); x < Math.round(x1); x++) set(x, y, 184, 255, 47)
  }
  const S = size
  rect(S * 0.20, S * 0.47, S * 0.80, S * 0.53) // barra
  rect(S * 0.20, S * 0.36, S * 0.27, S * 0.64) // anilha externa esq
  rect(S * 0.29, S * 0.40, S * 0.35, S * 0.60) // anilha interna esq
  rect(S * 0.73, S * 0.36, S * 0.80, S * 0.64) // anilha externa dir
  rect(S * 0.65, S * 0.40, S * 0.71, S * 0.60) // anilha interna dir
  return encodePNG(size, size, data)
}

function encodePNG(width, height, rgba) {
  // scanlines com byte de filtro 0
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride)
  }
  const idat = zlib.deflateSync(raw, { level: 9 })

  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
    const typeBuf = Buffer.from(type, 'ascii')
    const body = Buffer.concat([typeBuf, data])
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body) >>> 0)
    return Buffer.concat([len, body, crc])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))])
}

const outDir = path.resolve('public')
fs.mkdirSync(outDir, { recursive: true })
for (const size of [192, 512]) {
  fs.writeFileSync(path.join(outDir, `icon-${size}.png`), makeIcon(size))
  console.log(`icon-${size}.png escrito`)
}
