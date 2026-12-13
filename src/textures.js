import { paint, seeded } from './geometry.js'

export function asphalt() {
  return paint(512, 1024, (c, w, h) => {
    const rng = seeded(2029)
    const pixels = c.createImageData(w, h)
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i += 4) {
        const grit = (rng() + rng() - 0.9) * 14
        const r = grit + 8 * Math.cos(x * 0.047) + 3 * Math.cos(x * 0.39) + 5 * Math.sin(y * 0.05)
        const v = 16 + r
        pixels.data.set([v, v + 10, v + 18, 255], i)
      }
    c.putImageData(pixels, 0, 0)
    for (let i = 0; i < 6800; i++) {
      c.fillStyle = rng() > 0.6 ? '#bce4fa0a' : '#03040d30'
      c.fillRect(rng() * w, rng() * h, rng() * 2, 3 + rng() * 46)
    }
    for (let y = 0; y < h; y += 256) {
      c.fillStyle = '#010812c0'
      c.fillRect(0, y, w, 3)
      c.fillRect(0, y + 9, w, 1)
      c.fillStyle = '#e7ffff30'
      c.fillRect(0, y + 4, w, 1)
      for (let x = 0; x < w; x += 8) c.fillRect(x, y + 6, 4, 2)
    }
    for (const x of [0, 128, 256, 384, 508]) {
      c.fillStyle = '#03091390'
      c.fillRect(x, 0, 2, h)
      c.fillStyle = '#acc9d341'
      c.fillRect(x + 2, 0, 1, h)
      if (x > 0 && x < 508) {
        c.fillStyle = '#c6eeffad'
        for (let y = 55; y < h; y += 256) c.fillRect(x - 1, y, 4, 97)
      }
    }
    for (const side of [1, -1]) {
      c.save()
      if (side === -1) {
        c.translate(w, 0)
        c.scale(-1, 1)
      }
      c.fillStyle = '#030914'
      c.fillRect(0, 0, 28, h)
      c.fillStyle = '#a5bfd0'
      c.fillRect(29, 0, 3, h)
      c.fillStyle = '#415461'
      for (let y = -32; y < h; y += 24) {
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(24, y + 16)
        c.lineTo(24, y + 28)
        c.lineTo(0, y + 12)
        c.fill()
      }
      c.restore()
    }
  })
}

export function towers() {
  return paint(512, 1024, (c, w, h) => {
    const rand = seeded(99)
    c.fillStyle = '#061423'
    c.fillRect(0, 0, w, h)
    const lights = ['#5bb4e8', '#8fdaff', '#d6e6ee', '#156ab2', '#ffc177', '#d8ffff']
    for (let y = 0; y < h; y += 32) {
      c.fillStyle = rand() > 0.5 ? '#131b2a' : '#0e2232'
      c.fillRect(0, y, w, 31)
      c.fillStyle = '#030612'
      c.fillRect(0, y, w, 3)
      c.fillRect(0, y + 5, w, 13)
      for (let x = 0; x < w; x += 16) {
        const lit = rand() > 0.56
        const color = lights[Math.floor(rand() * lights.length)]
        c.fillStyle = lit ? color : '#192c40'
        c.globalAlpha = 0.28 + rand() * 0.72
        c.shadowColor = color
        c.shadowBlur = lit ? 7 : 0
        c.fillRect(x + 2, y + 6, 12, 11)
        c.shadowBlur = 0
        c.globalAlpha = 1
        c.fillStyle = '#04112080'
        c.fillRect(x + 5, y + 6, 2, 11)
        c.fillRect(x, y + 9, 16, 1)
        if (rand() < 0.3) c.fillRect(x, y + 13, 16, 4)
        if (rand() > 0.72) {
          c.fillStyle = '#31414e'
          c.fillRect(x, y + 20, 14, 8)
          c.fillStyle = '#111e2a'
          c.fillRect(x + 3, y + 21, 8, 6)
        }
      }
    }
    for (let x = 0; x < w; x += 64) {
      c.fillStyle = '#000818'
      c.fillRect(x, 0, 5, h)
      c.fillStyle = '#4a6374'
      c.fillRect(x + 4, 0, 1, h)
      c.fillStyle = '#021226'
      c.fillRect(x + 53, 0, 3, h)
    }
  })
}

export function overhead(spec) {
  return paint(1024, 128, (c) => {
    c.fillStyle = '#030b14'
    c.fillRect(0, 0, 1024, 128)
    c.strokeStyle = '#eeff26'
    c.lineWidth = 4
    c.strokeRect(3, 3, 1018, 122)
    c.save()
    c.transform(1, 0, -0.2, 1, 12, 0)
    c.textAlign = 'center'
    c.font = '900 76px Oxanium,sans-serif'
    c.fillStyle = '#f6fbff'
    c.fillText(spec.name, 512, 94, 668)
    c.restore()
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 7; j++) {
        if ((i + j) % 2) continue
        c.fillStyle = '#eeff26'
        c.fillRect(17 + i * 15, 12 + j * 15, 15, 15)
        c.fillRect(901 + i * 15, 12 + j * 15, 15, 15)
      }
  })
}
