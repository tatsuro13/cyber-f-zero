import { paint, seeded } from './geometry.js'

// The last column links a shop to the matching piece of bent-tube artwork.
export const shops = [
  ['九龍', 'KOWLOON', '#ff1634', 0],
  ['茶餐廳', 'CHA CHAAN TENG', '#05eacb', 8],
  ['雲吞麵', 'WONTON NOODLES', '#ff2476', 1],
  ['金鳳', 'GOLDEN PHOENIX', '#ff8123', 7],
  ['旺角', 'MONG KOK', '#ff1c4c', 4],
  ['夜上海', 'SHANGHAI NIGHTS', '#f223b4', 6],
  ['冰室', 'BING SUTT', '#00eaff', 8],
  ['麻雀館', 'MAHJONG CLUB', '#12f08d', 5],
  ['彌敦道', 'NATHAN ROAD', '#38cbff', 4],
  ['電光', 'ELECTRIC', '#ff4c1e', 7],
  ['龍記燒味', 'LUNG KEE BBQ', '#ff2340', 0],
  ['金魚街', 'GOLDFISH MARKET', '#ff6d13', 2],
  ['廟街', 'TEMPLE STREET', '#ff1145', 5],
  ['新光戲院', 'SUNLIGHT CINEMA', '#ff45d3', 7],
  ['福星', 'LUCKY STAR', '#ff283a', 4],
  ['潮州粥', 'CHIU CHOW', '#00decf', 1],
  ['維港', 'VICTORIA HARBOUR', '#18e2ff', 3],
  ['海鮮酒家', 'SEAFOOD HOUSE', '#ff423a', 2],
  ['天星', 'STAR PIER', '#00dfbd', 3],
  ['尖沙咀', 'TSIM SHA TSUI', '#298aff', 3],
  ['霓虹', 'NEON CLUB', '#ff19a3', 6],
  ['金龍', 'GOLDEN DRAGON', '#fc3318', 0],
  ['深水埗', 'SHAM SHUI PO', '#00efbc', 4],
  ['星光酒吧', 'STARLIGHT BAR', '#b346ff', 6],
  ['太平山', 'VICTORIA PEAK', '#ff3b23', 7],
  ['觀景台', 'SKY TERRACE', '#00ddff', 7],
  ['山頂', 'THE PEAK', '#f644bd', 7],
  ['雲海', 'CLOUD NINE', '#997aff', 6],
  ['極速', 'HYPER DRIVE', '#ff6034', 0],
  ['鳳凰閣', 'PHOENIX HOUSE', '#ff1248', 7],
  ['點心', 'DIM SUM', '#16f1b3', 8],
  ['蘭桂坊', 'LAN KWAI FONG', '#ef27f4', 6],
]
export const streets = [
  ['旺角', 'Mong Kok', '油麻地', 'Yau Ma Tei', '佐敦', 'Jordan', '尖沙咀', 'Tsim Sha Tsui'],
  ['維多利亞港', 'Victoria Harbour', '中環', 'Central', '灣仔', 'Wan Chai', '銅鑼灣', 'Causeway Bay'],
  ['山頂道', 'Peak Road', '太平山', 'Victoria Peak', '盧吉道', 'Lugard Road', '觀景台', 'Sky Terrace'],
  ['桜小路', 'Sakura Lane', '錦橋', 'Nishiki Bridge', '竹林', 'Bamboo Grove', '城下町', 'Castle Town'],
  ['青馬大橋', 'Tsing Ma Bridge', '馬灣', 'Ma Wan', '青衣', 'Tsing Yi', '汲水門', 'Kap Shui Mun'],
  ['赤柱峽', 'Stanley Gap', '舂坎角', 'Chung Hom Kok', '淺水灣', 'Repulse Bay', '大潭', 'Tai Tam'],
  ['紅磡', 'Hung Hom', '觀音街', 'Kun Yam Street', '黃埔', 'Whampoa', '海心公園', 'Hoi Sham Park'],
  ['天梯', 'Sky Lift', '星環', 'Stellar Ring', '雲海', 'Cloud Sea', '天頂', 'Zenith'],
]
const gothic = '"PingFang TC", "Hiragino Sans GB", "Microsoft JhengHei", "Noto Sans CJK TC", sans-serif'
const brush = '"Kaiti TC", "BiauKai", "Songti TC", "Hiragino Mincho ProN", "Yu Mincho", serif'

function tube(c, color, path, thickness = 4) {
  c.strokeStyle = color
  c.shadowColor = color
  c.shadowBlur = thickness * 3
  c.lineWidth = thickness * 1.9
  path()
  c.shadowBlur = 3
  c.strokeStyle = '#fff8db'
  c.lineWidth = thickness * 0.57
  path()
  c.shadowBlur = 0
}

function letters(c, text, x, y, width, color, style) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  c.shadowBlur = 17
  c.shadowColor = color
  c.strokeStyle = color
  c.lineWidth = 10
  c.strokeText(text, x, y, width)
  c.shadowBlur = 4
  c.fillStyle = style === 0 ? '#fff2d2' : '#f2ffff'
  c.fillText(text, x, y, width)
  if (style === 2) {
    c.lineWidth = 5.4
    c.strokeStyle = '#fffadd'
    c.strokeText(text, x, y, width)
    c.fillStyle = color
    c.fillText(text, x, y, width)
  }
  c.shadowBlur = 0
}

function backing(c, w, h, color, bright) {
  c.fillStyle = bright ? color : '#040914'
  c.fillRect(0, 0, w, h)
  const t = c.createLinearGradient(0, 0, w, h * 0.23)
  t.addColorStop(0, color + '85')
  t.addColorStop(0.32, '#0d071158')
  t.addColorStop(0.65, color + '33')
  t.addColorStop(1, '#0a001355')
  c.fillStyle = t
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#04031162'
  for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 1.8)
}

function blade(c, [zh, en, color], i) {
  const w = 224,
    h = 576
  const style = [2, 1, 0, 3, 3, 2, 1, 0][i % 8]
  const accent = ['#ffd365', '#ff1d52', color, '#fff0aa'][style]
  backing(c, w, h, color, style === 3)
  if (style === 1 || style === 2) {
    tube(c, color, () => c.strokeRect(8, 9, w - 16, h - 18))
    tube(c, accent, () => c.strokeRect(16, 17, w - 32, h - 34), 2.1)
  } else if (style === 3) {
    c.strokeStyle = '#ffedbb'
    c.lineWidth = 5
    c.strokeRect(7, 7, w - 14, h - 14)
    c.strokeRect(18, 18, w - 36, h - 36)
  } else {
    tube(c, color, () => c.strokeRect(19, 19, w - 38, h - 38), 3)
    c.fillStyle = '#ffdf83'
    for (let y = 12; y < h; y += 17) for (const x of [7, w - 7]) c.fillRect(x - 3, y - 3, 6, 6)
  }
  const step = 466 / zh.length
  const fontSize = Math.min(165, step * 0.89)
  c.font = (style === 1 ? '800 ' : '900 ') + fontSize + 'px ' + (style === 1 || style === 2 ? gothic : brush)
  ;[...zh].forEach((char, j) => {
    const y = 27 + (j + 0.5) * step
    if (style === 1) {
      c.lineWidth = 2
      c.strokeStyle = color
      c.beginPath()
      c.arc(w / 2, y, Math.min(87, step * 0.475), 0, Math.PI * 2)
      c.stroke()
    }
    letters(c, char, w / 2, y + 5, style === 1 ? 135 : 165, style === 3 ? '#920411' : color, style)
  })
  c.fillStyle = style === 3 ? '#330917' : accent
  c.fillRect(24, 499, w - 48, 46)
  c.font = '900 26px Rajdhani, sans-serif'
  c.fillStyle = style === 3 ? '#ffeac4' : '#0d0619'
  c.fillText(en, w / 2, 524, 165)
  for (const x of [14, w - 14])
    for (const y of [13, h - 13]) {
      c.fillStyle = '#151525'
      c.fillRect(x - 3, y - 3, 6, 6)
    }
}
function shopfront(c, [zh, en, color], i) {
  backing(c, 512, 148, color, i % 5 === 0)
  tube(c, color, () => c.strokeRect(7, 7, 498, 134), 4.5)
  c.font = '900 83px ' + (i % 2 ? brush : gothic)
  const stride = 385 / zh.length
  ;[...zh].forEach((char, k) => letters(c, char, 64 + stride * (0.5 + k), 55, stride * 0.94, color, i % 2))
  c.fillStyle = '#fff2cc'
  c.font = '700 29px Oxanium,sans-serif'
  c.fillText(en, 256, 117, 394)
  for (const x of [28, 484])
    for (const y of [29, 52, 75, 98, 121]) {
      c.fillStyle = i % 2 ? '#fffad4' : '#ffac53'
      c.fillRect(x - 4, y - 4, 8, 8)
    }
}

// Bake glyphs once, never while the camera moves. Each shop gets both
// a projecting blade and a wider transom with its own type treatment.
let blades, fronts
export function lettering() {
  function atlas(w, h, cols, draw) {
    return paint(w * cols, h * (shops.length / cols), (c) => {
      shops.forEach((shop, i) => {
        c.save()
        c.translate((i % cols) * w, Math.floor(i / cols) * h)
        c.beginPath()
        c.rect(0, 0, w, h)
        c.clip()
        draw(c, shop, i)
        c.restore()
      })
    })
  }
  blades ??= atlas(224, 576, 8, blade)
  fronts ??= atlas(512, 148, 4, shopfront)
  return { blades, fronts }
}

export function wayfinding(index) {
  const route = streets[index]
  return paint(1024, 840, (c) => {
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(0, i * 210)
      c.fillStyle = index === 0 ? '#064da5' : index === 1 ? '#007153' : '#195496'
      c.fillRect(0, 0, 1024, 210)
      c.strokeStyle = c.fillStyle = '#f1ffff'
      c.lineWidth = 5
      c.strokeRect(9, 9, 1006, 192)
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.font = '700 89px ' + gothic
      c.fillText(route[i * 2], 500, 73, 568)
      c.font = '700 60px sans-serif'
      c.fillText(route[i * 2 + 1], 500, 156, 576)
      c.fillStyle = '#ffcc00'
      c.fillRect(57, 46, 108, 118)
      c.fillStyle = '#111721'
      c.font = '900 72px Oxanium,sans-serif'
      c.fillText(String(i + 1 + index * 4), 111, 113)
      c.strokeStyle = '#edffff'
      c.lineWidth = 16
      c.beginPath()
      c.moveTo(902, 167)
      c.lineTo(902, 42)
      c.moveTo(851, 97)
      c.lineTo(902, 42)
      c.lineTo(953, 97)
      c.stroke()
      c.restore()
    }
  })
}

// Close to the track, ageing apartment blocks sit behind the neon shop signs.
// Four staggered bands of windows include shades, external AC and pipes.
export function tenement() {
  return paint(768, 1024, (c, w, h) => {
    const rnd = seeded(4081)
    const tile = (x, y, w, h, col) => {
      c.fillStyle = col
      c.fillRect(x, y, w, h)
    }
    tile(0, 0, w, h, '#162031')
    const colours = ['#ffac70', '#fce89a', '#74d9fc', '#ff727e', '#affeff']
    for (let y = 0; y < h; y += 128) {
      tile(0, y, w, 8, '#080e1b')
      tile(0, y + 9, w, 2, '#395061')
      for (let x = 0; x < w; x += 96) {
        const shade = rnd()
        const light = colours[Math.floor(rnd() * colours.length)]
        tile(x + 1, y + 12, 90, 89, shade > 0.7 ? '#3a3036' : '#263544')
        tile(x + 4, y + 15, 84, 81, '#080c15')
        for (let i = 0; i < 4; i++) {
          const left = x + 7 + i * 20
          c.globalAlpha = shade > 0.62 ? 0.38 + 0.47 * rnd() : 0.23
          tile(left, y + 18, 17, 68, shade > 0.62 ? light : '#5484a7')
          c.globalAlpha = 1
          tile(left, y + 34, 17, 4, '#080f1c')
          if (rnd() < 0.48) tile(left + 4, y + 40, 12, 46, '#080e26a3')
        }
        if (shade < 0.55) for (let j = 0; j < 12; j++) tile(x + 6, y + 20 + j * 5, 79, 2, '#091120')
        if (rnd() > 0.45) {
          const left = x + 8 + rnd() * 33
          tile(left + 2, y + 80, 47, 35, '#050913')
          tile(left, y + 76, 45, 32, '#45505a')
          tile(left + 2, y + 77, 41, 3, '#697376')
          c.fillStyle = '#101823'
          c.beginPath()
          c.arc(left + 16, y + 93, 12, 0, Math.PI * 2)
          c.fill()
          for (let k = 0; k < 8; k++) tile(left + 4, y + 82 + k * 3, 25, 1, '#596272')
          for (let k = 0; k < 3; k++) tile(left + 31 + k * 4, y + 81, 2, 21, '#182532')
        }
        tile(x + 92, y, 4, 128, '#070e19')
        tile(x + 91, y, 1, 128, '#495365')
        for (let i = 0; i < 4; i++) tile(x + rnd() * 90, y + 97, 2 + rnd() * 4, rnd() * 28, '#080d173d')
      }
      tile(0, y + 116, w, 5, '#060917')
      tile(0, y + 123, w, 1, '#52575f')
    }
    for (let i = 0; i < 3000; i++) tile(rnd() * w, rnd() * h, 1 + rnd() * 4, 1 + rnd() * 15, '#0d061121')
  })
}
