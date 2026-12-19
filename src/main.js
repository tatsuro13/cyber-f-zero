import './style.css'
import './menus.css'
import './courses.css'
import './finale.css'
import { coast, results, smooth, RESULTS_AT } from './finale.js'
import {
  Course,
  circuits,
  Race,
  machines,
  rivals,
  FIELD_SIZE,
  metersPerUnit,
  speedometer,
  timeText,
  mod,
  clamp,
} from './race.js'
import { drawRoute, traceRoute } from './route.js'
import { Sound } from './audio.js'
import { World } from './world.js'

const $ = (id) => document.getElementById(id)
const show = (id, on) => ($(id).hidden = !on)
const set = (id, text) => {
  if ($(id).textContent !== String(text)) $(id).textContent = text
}
const listen = (id, fn) => $(id).addEventListener('click', fn)
const read = (k, fallback = 0) => {
  try {
    return Number(localStorage.getItem('nr.' + k) ?? fallback)
  } catch {
    return fallback
  }
}
const write = (k, v) => {
  try {
    localStorage.setItem('nr.' + k, v)
  } catch {
    /* Storage may be disabled. */
  }
}
const n2 = (n) => String(n).padStart(2, '0')
set('fieldSize', FIELD_SIZE)
set('rivalCount', rivals.length)
const sound = new Sound(Boolean(read('audio', 1)))
const courses = circuits.map((_, i) => new Course(i))
set('courseTotal', ' / ' + n2(courses.length))
const choices = courses.map(({ index, spec }) => {
  const btn = document.createElement('button')
  const panorama = document.createElement('div')
  panorama.className = 'panorama'
  $('scenery').append(panorama)
  panorama.dataset.art = btn.dataset.art = index
  btn.innerHTML = '<b>' + n2(index + 1) + '</b><span>' + spec.title + '</span>'
  btn.addEventListener('click', () => choose(index))
  $('choices').append(btn)
  return btn
})
let route, routeStart, finishAge, lastShot
let track,
  model = clamp(read('model') | 0, 0, machines.length - 1),
  preview,
  mode,
  world,
  race,
  paused,
  countdown,
  toast,
  flash,
  side,
  accum,
  lastCount
const keys = new Set(),
  pointers = new Map()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const fx = $('fx'),
  g = fx.getContext('2d')
const streaks = Array.from({ length: 130 }, () => [Math.random(), Math.random(), Math.random()])
let width,
  height,
  now = 0,
  prev = 0

function resize() {
  width = fx.width = innerWidth
  height = fx.height = innerHeight
  world?.resize()
  lastShot = -1
}
resize()
addEventListener('resize', resize)
function drawMap(id, live = false) {
  const el = $(id),
    c = el.getContext('2d'),
    { width: w, height: h } = el
  const [cx, cz] = track.mapCenter
  const k = Math.min((w - 30) / track.mapSize[0], (h - 30) / track.mapSize[1])
  const x = (p) => w / 2 + (p.x - cx) * k,
    y = (p) => h / 2 + (p.z - cz) * k
  c.clearRect(0, 0, w, h)
  c.beginPath()
  for (let i = 0; i < track.count; i += 5) {
    const p = track.frames[i].p
    c.lineTo(x(p), y(p))
  }
  c.closePath()
  c.lineWidth = live ? 15 : 10
  c.strokeStyle = live ? '#020d1cce' : '#0009'
  c.stroke()
  c.lineWidth = live ? 6 : 5
  c.strokeStyle = live ? '#eaf9ffce' : '#fff'
  c.stroke()
  function dot(s, color, r) {
    const p = track.sample(s).p
    c.beginPath()
    c.arc(x(p), y(p), r, 0, Math.PI * 2)
    c.fillStyle = color
    c.lineWidth = 3
    c.strokeStyle = '#020515'
    c.fill()
    c.stroke()
  }
  if (live) {
    // Trace the actual next section across forks in the bird's-eye view.
    if (track.spec.skyway) {
      c.beginPath()
      for (let d = 0; d <= 178; d += 6) {
        const p = track.frames[Math.floor((race.distance + d) / track.step) % track.count].p
        c.lineTo(x(p), y(p))
      }
      c.lineWidth = 10
      c.strokeStyle = '#efff00'
      c.stroke()
    }
    for (const b of race.bots) dot(b.distance, '#ff3a5e', 8)
    dot(race.distance, '#efff00', 13)
  } else dot(0, '#ff5619', 12)
}

function choose(index) {
  track = courses[mod(index, courses.length)]
  write('course', track.index)
  const koto = track.spec.name === 'KOTO'
  $('backdrop').classList.toggle('koto', koto)
  set('location', koto ? 'JAPAN' : 'HONG KONG')
  set('tagline', koto ? '古都疾走' : '香港極速')
  set('activeCar', machines[model].name + ' / ' + machines[model].code)
  document.querySelector('h1').setAttribute('aria-label', 'NEON RUSH ' + $('tagline').textContent)
  set('course', track.spec.title)
  set('number', n2(track.index + 1))
  const record = read('best' + track.index)
  set('record', record ? timeText(record) : '--:--.---')
  drawMap('preview')
  if (mode !== 'courses') return
  Array.from($('scenery').children).forEach((scene, i) => scene.classList.toggle('active', i === track.index))
  $('difficulty').dataset.level = track.spec.difficulty
  choices.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === track.index)))
  set('courseId', 'COURSE ' + n2(track.index + 1))
  set('district', track.spec.title)
  set('courseName', track.spec.name)
  set('courseRecord', $('record').textContent)
  routeStart = now
  route = drawRoute($('layout'), track)
  $('trace').getContext('2d').clearRect(0, 0, $('trace').width, $('trace').height)
  set('km', ((track.length * metersPerUnit) / 1000).toFixed(2))
  set('elevation', Math.round(route.relief * metersPerUnit))
  $('difficulty').setAttribute('aria-label', ['初級', '中級', '上級'][track.spec.difficulty])
  if (!reduced)
    $('courseDetails').animate(
      [
        { opacity: 0.1, transform: 'translateX(-20px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 260, easing: 'ease-out' },
    )
}
function openCourses(index = track.index) {
  switchTo('courses')
  choose(index)
}
function switchTo(next) {
  if (mode === 'finish') sound.stopFinale()
  mode = document.body.dataset.mode = next
  show('home', next === 'home')
  show('garage', next === 'garage')
  show('ceremony', next === 'finish')
  show('courses', next === 'courses')
  show('hud', next === 'race')
  show('pauseGame', next === 'race')
  keys.clear()
  clearPointers()
  sound.drive(null)
  g.clearRect(0, 0, width, height)
}
function toMenu() {
  $('modal').close()
  switchTo('home')
  choose(track?.index ?? read('course') | 0)
}
function openModal(id) {
  for (const part of ['help', 'pause', 'failure']) show(part, part === id)
  show('closeModal', id !== 'pause')
  if (id === 'pause') {
    $('pause').append($('raceActions'))
    $('restart').className = 'outline'
    show('raceActions', true)
  }
  $('modal').showModal()
  $(id === 'pause' ? 'resume' : 'closeModal').focus()
}
function init3D() {
  if (world) return true
  try {
    world = new World($('scene'))
    return true
  } catch (e) {
    console.error(e)
    openModal('failure')
    return false
  }
}
function garageCar(idx) {
  preview = mod(idx, machines.length)
  const m = machines[preview]
  world.preview(preview)
  set('vehicle', m.name)
  set('modelIndex', 'MODEL ' + n2(preview + 1) + ' / ' + n2(machines.length))
  set('carNumber', m.make + ' / ' + m.code)
  set('type', m.desc)
  set('make', m.make + '  /  ' + (m.code === 'R34' ? 'GT-R ' : '') + m.code)
  $('stats').replaceChildren()
  for (const [label, value] of [
    ['最高速度', 72 + (m.speed - 148) * 1.8],
    ['加速性能', m.accel * 1.6],
    ['旋回性能', m.turn * 3.4],
  ]) {
    const row = document.createElement('div'),
      bar = document.createElement('span'),
      fill = document.createElement('i')
    row.textContent = label
    fill.style.width = value + '%'
    bar.append(fill)
    row.append(bar)
    $('stats').append(row)
  }
}
function confirmCar() {
  model = preview
  write('model', model)
  toMenu()
}
function notice(text, duration) {
  toast = duration
  set('toast', text)
}
function event(name, extra) {
  if (name === 'flyby') return sound.flyby(extra)
  if (name === 'finish') return finishRace()
  sound.cue(name)
  if (name === 'lap') notice(extra === 3 ? 'FINAL LAP' : 'LAP 02', 1.35)
  if (name === 'pad') notice('BOOST +20', 0.74)
  if (name === 'drift') notice('DRIFT BOOST', 0.85)
  if (name === 'rail' || name === 'contact') {
    flash = name === 'rail' ? 0.39 : 0.16
    side = extra
  }
}
function finishRace() {
  const key = 'best' + track.index
  const { record, winner, suffix, bestLap } = results(race, read(key))
  if (record) write(key, race.time)
  set('resultCourse', track.spec.name)
  set('resultCraft', machines[model].name + '  /  ' + machines[model].code)
  set('resultRank', race.rank)
  set('ordinal', suffix)
  set('finishHeading', winner ? 'WINNER' : 'PLACE')
  set('placeFlash', race.rank + suffix + ' PLACE')
  set('timeFlash', timeText(race.time))
  set('finalTime', timeText(race.time))
  show('newRecord', record)
  $('lapTimes').replaceChildren(
    ...race.lapTimes.map((split, i) => {
      const row = document.createElement('div')
      const lap = document.createElement('span')
      lap.textContent = 'LAP ' + n2(i + 1)
      row.append(lap)
      if (i === bestLap) {
        const badge = document.createElement('small')
        badge.textContent = 'BEST LAP'
        row.append(badge)
        row.className = 'fastest'
      }
      const time = document.createElement('b')
      time.textContent = timeText(split)
      row.append(time)
      return row
    }),
  )
  $('result').append($('raceActions'))
  $('restart').className = 'primary'
  show('raceActions', true)
  switchTo('finish')
  playFinish()
}
function playFinish() {
  finishAge = reduced ? 5.5 : 0
  lastShot = -1
  show('result', false)
  show('replayFinish', false)
  show('skipFinish', !reduced)
  document.activeElement?.blur()
  sound.finale(race.rank === 1)
  renderFinish(0)
}
function skipFinish() {
  if (mode !== 'finish' || finishAge >= RESULTS_AT) return
  finishAge = 5.5
  sound.stopFinale()
  renderFinish(0.5)
}
function renderFinish(dt) {
  const t = finishAge
  if (lastShot >= 0 && (reduced || (t > 10 && t - lastShot < 1 / 30))) return
  lastShot = t
  const ready = t >= RESULTS_AT
  if (ready && $('result').hidden) {
    show('skipFinish', false)
    show('result', true)
    show('replayFinish', !reduced)
  }
  const fade = smooth(RESULTS_AT, RESULTS_AT + 0.55, t)
  const hit = 1 - smooth(0, 0.48, t)
  const enter = 1 - smooth(0.03, 0.38, t),
    exit = smooth(1.57, 2.08, t)
  const banner = $('finishBanner')
  show('finishBanner', exit < 1)
  if (exit < 1) {
    banner.style.opacity = smooth(0.02, 0.16, t) * (1 - exit)
    banner.style.transform =
      'translate(-50%,-50%) rotate(-4deg) scale(' +
      (1.04 + 0.55 * enter - 0.07 * t + 0.09 * exit) +
      ') translateX(' +
      exit * 14 +
      '%)'
  }
  $('flashLight').style.opacity = hit
  $('ceremony').style.setProperty('--reveal', fade)
  $('ceremony').style.setProperty('--bars', smooth(0, 0.42, t) * (1 - fade))
  world.render(coast(race, t), countdown - t, dt, reduced, t)
}
function start() {
  $('modal').close()
  if (!init3D()) return
  switchTo('race')
  race = new Race(track, model, event)
  countdown = 3.1
  paused = false
  lastCount = -1
  flash = toast = accum = 0
  set('toast', '')
  set('count', '3')
  world.prepare(track, model)
  prev = 0
  repaint()
}
function pause() {
  if (mode !== 'race' || paused || race.finished) return
  paused = true
  keys.clear()
  clearPointers()
  sound.drive(null)
  openModal('pause')
}
function resume() {
  if (!paused) return
  $('modal').close()
  paused = false
  prev = 0
}
function refreshSound() {
  $('audio')
    .querySelector('use')
    .setAttribute('href', sound.enabled ? '#sound' : '#mute')
  $('audio').setAttribute('aria-label', sound.enabled ? 'サウンドをオフ' : 'サウンドをオン')
  $('audio').setAttribute('aria-pressed', String(sound.enabled))
}
function clearPointers() {
  pointers.clear()
  document.querySelectorAll('.held').forEach((el) => el.classList.remove('held'))
}
function advance(delta) {
  if (mode === 'home') openCourses(track.index + delta)
  else if (mode === 'courses') choose(track.index + delta)
  else if (mode === 'garage') garageCar(preview + delta)
}

document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('button')) {
      sound.unlock()
      if (!e.target.closest('#audio')) sound.cue('click')
      if (e.detail > 0 && e.target.closest('button') === document.activeElement) document.activeElement.blur()
    }
  },
  true,
)
listen('audio', () => {
  sound.set(!sound.enabled)
  sound.cue('click')
  write('audio', +sound.enabled)
  refreshSound()
})
refreshSound()
if (!document.fullscreenEnabled) show('fullscreen', false)
listen('fullscreen', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    show('fullscreen', false)
  }
})
document.addEventListener('fullscreenchange', () => {
  $('fullscreen')
    .querySelector('use')
    .setAttribute('href', document.fullscreenElement ? '#shrink' : '#full')
  $('fullscreen').setAttribute('aria-label', document.fullscreenElement ? '全画面を終了' : '全画面表示')
})
for (const id of ['prevTrack', 'prevCar', 'showPrev']) listen(id, () => advance(-1))
for (const id of ['nextTrack', 'nextCar', 'showNext']) listen(id, () => advance(1))
listen('courseButton', () => openCourses())
listen('courseBack', toMenu)
listen('courseStart', start)
let swipe
$('courses').addEventListener('pointerdown', (e) => {
  swipe = e.isPrimary && !e.target.closest('button') ? e : null
})
$('courses').addEventListener('pointerup', (e) => {
  if (!swipe || swipe.pointerId !== e.pointerId) return
  const dx = e.clientX - swipe.clientX,
    dy = e.clientY - swipe.clientY
  swipe = null
  if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.4)) {
    advance(-Math.sign(dx))
    sound.cue('click')
  }
})
// Rotate the model on the open side of the turntable, without stealing
// pointer events from the controls or the selection sheet.
const turntable = $('turntable')
let drag
function rotateCar(angle) {
  world.manualPreview = true
  world.display.rotation.y = angle
}
turntable.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return
  e.preventDefault()
  turntable.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, angle: world.display.rotation.y, moved: false }
})
turntable.addEventListener('pointermove', (e) => {
  if (!drag || !turntable.hasPointerCapture(e.pointerId)) return
  const dx = e.clientX - drag.x
  if (Math.abs(dx) > 3) drag.moved = true
  if (drag.moved) rotateCar(drag.angle + (dx * Math.PI * 2) / Math.min(width, 800))
})
turntable.addEventListener('pointerup', (e) => {
  if (drag && !drag.moved && turntable.hasPointerCapture(e.pointerId)) rotateCar(drag.angle + Math.PI / 2)
})
turntable.addEventListener('lostpointercapture', () => {
  drag = null
})
turntable.addEventListener('click', (e) => {
  if (e.detail === 0) rotateCar(world.display.rotation.y + Math.PI / 2)
})
turntable.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.code)) return
  e.stopPropagation()
  e.preventDefault()
  rotateCar(world.display.rotation.y + ((e.code === 'ArrowLeft' ? -1 : 1) * Math.PI) / 12)
})
listen('garageButton', () => {
  if (!init3D()) return
  switchTo('garage')
  garageCar(model)
})
listen('back', toMenu)
listen('selectCar', confirmCar)
listen('helpButton', () => openModal('help'))
listen('closeModal', () => $('modal').close())
listen('ok', () => $('modal').close())
listen('pauseGame', pause)
listen('resume', resume)
listen('homeButton', toMenu)
listen('skipFinish', skipFinish)
listen('replayFinish', playFinish)
listen('start', start)
listen('restart', start)
$('modal').addEventListener('cancel', (e) => {
  if (mode === 'race') {
    e.preventDefault()
    if (paused) resume()
    else toMenu()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.addEventListener('blur', () => {
  keys.clear()
  clearPointers()
  pause()
})
addEventListener('keydown', (e) => {
  const k = e.code
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if ($('modal').open) {
    if (k === 'KeyP' && mode === 'race' && paused && !e.repeat) {
      e.preventDefault()
      resume()
    }
    return
  }
  if ((k === 'Enter' || k === 'Space') && document.activeElement?.tagName === 'BUTTON') return
  if (
    ![
      'Space',
      'Enter',
      'KeyA',
      'KeyD',
      'KeyC',
      'KeyS',
      'KeyP',
      'Escape',
      'ArrowLeft',
      'ArrowRight',
      'ArrowDown',
      'ShiftLeft',
      'ShiftRight',
    ].includes(k)
  )
    return
  e.preventDefault()
  if (e.repeat) return
  sound.unlock()
  if (mode === 'finish') {
    if (finishAge < RESULTS_AT) {
      if (k === 'Escape' || k === 'Enter') skipFinish()
    } else if (k === 'Escape') toMenu()
    else if (k === 'Enter') start()
    return
  }
  if (mode === 'race') {
    if (k === 'Escape' || k === 'KeyP') pause()
    else keys.add(k)
    return
  }
  if (k === 'Escape' && (mode === 'garage' || mode === 'courses')) toMenu()
  if (k === 'KeyC' && mode === 'home') openCourses()
  if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(k)) {
    advance(['ArrowLeft', 'KeyA'].includes(k) ? -1 : 1)
    sound.cue('click')
  }
  if (k === 'Enter' || k === 'Space') {
    if (mode === 'home' || mode === 'courses') start()
    else confirmCar()
  }
})
addEventListener('keyup', (e) => keys.delete(e.code))
for (const btn of document.querySelectorAll('[data-key]')) {
  btn.onpointerdown = (e) => {
    e.preventDefault()
    btn.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, btn.dataset.key)
    btn.classList.add('held')
  }
  btn.onlostpointercapture = (e) => {
    pointers.delete(e.pointerId)
    btn.classList.remove('held')
  }
}
function input() {
  const touch = Array.from(pointers.values())
  const down = (...codes) => codes.some((k) => keys.has(k) || touch.includes(k))
  return {
    turn: Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft')),
    boost: down('ShiftLeft', 'ShiftRight', 'Space'),
    brake: down('KeyS', 'ArrowDown'),
  }
}
function repaint() {
  set('timer', timeText(race.time))
  set('rank', race.rank)
  set('speed', speedometer(race.speed))
  set('lap', n2(race.lap))
  set('charge', Math.floor(race.power) + '%')
  $('energy').style.width = race.power + '%'
  $('energy').style.background = race.exhausted ? '#ff3058' : race.draft ? '#23fdff' : ''
  if (race.drift > 0) set('toast', race.drift === 1 ? 'RELEASE!' : 'DRIFT')
  else if (toast <= 0) set('toast', race.boosting ? 'BOOST' : race.draft ? 'SLIPSTREAM' : '')
  drawMap('map', true)
}
function nameplates() {
  const nearby = []
  for (const [i, bot] of race.bots.entries()) {
    const gap = mod(bot.distance - race.distance + 3, track.length) - 3
    if (gap < 1 || gap > 68 || !world.bots[i].visible) continue
    const p = world.bots[i].position.clone()
    p.y += 2.76
    p.project(world.camera)
    const x = Math.round(((p.x + 1) * width) / 2)
    const y = Math.round(((1 - p.y) * height) / 2) - 6
    if (x < 35 || x > width - 35 || y < height * 0.27 || y > height * 0.75) continue
    if (countdown > -0.67 && Math.abs(x - width / 2) < Math.min(width * 0.26, height * 0.22)) continue
    nearby.push({ x, y, gap, pilot: bot.pilot })
  }
  const size = clamp(height * 0.016, 11, 16)
  const placed = []
  g.save()
  g.font = '700 italic ' + size + 'px Oxanium, sans-serif'
  g.textAlign = 'center'
  for (const tag of nearby.sort((a, b) => a.gap - b.gap)) {
    const { x, y, gap, pilot } = tag
    if (placed.some((p) => Math.abs(p.x - x) < size * 6 && Math.abs(p.y - y) < size * 2.6)) continue
    g.globalAlpha = Math.min(1, (68 - gap) / 16, (gap - 1) / 4)
    const half = Math.ceil(g.measureText(pilot.name).width / 2) + 8
    g.fillStyle = '#030b15d9'
    g.fillRect(x - half, y - size * 1.7, half * 2, size * 1.6)
    g.fillStyle = '#ffffff'
    g.fillText(pilot.name, x, y - size * 0.53)
    g.fillStyle = pilot.color
    g.fillRect(x - half, y - 2, half * 2, 2)
    g.beginPath()
    g.moveTo(x - 5, y)
    g.lineTo(x + 5, y)
    g.lineTo(x, y + 4)
    g.fill()
    placed.push(tag)
    if (placed.length >= (width < 640 ? 2 : 3)) break
  }
  g.restore()
}
function effects() {
  g.clearRect(0, 0, width, height)
  if (reduced) return
  if (mode === 'home' || mode === 'courses') {
    if (track.spec.name === 'KOTO' || (mode === 'courses' && track.index !== 0)) return
    g.strokeStyle = '#9dd7f133'
    g.beginPath()
    for (const [a, b, k] of streaks) {
      const x = mod(a - now * (k + 0.3) * 0.09, 1) * width,
        y = mod(b + now * (k + 0.3) * 0.58, 1) * height
      g.moveTo(x, y)
      g.lineTo(x - k * 5, y + k * 18)
    }
    g.stroke()
    return
  }
  if (flash > 0) {
    const x = side > 0 ? width : 0
    const grad = g.createLinearGradient(x, 0, x - side * width * 0.42, 0)
    grad.addColorStop(0, 'rgba(255,45,18,' + flash * 1.65 + ')')
    grad.addColorStop(1, 'transparent')
    g.fillStyle = grad
    g.fillRect(0, 0, width, height)
    const t = 1 - flash / 0.4
    g.beginPath()
    for (const [a, b, k] of streaks.slice(0, 36)) {
      const x = width * 0.5 + side * height * (0.19 + (b - 0.3) * t * 0.49)
      const y = height * (0.74 + (a - 0.5) * t * 0.62 + t * t * 0.23)
      g.moveTo(x, y)
      g.lineTo(x - side * height * (b - 0.28) * 0.14 * k, y - height * (a - 0.25) * k * 0.15)
    }
    g.strokeStyle = 'rgba(255,192,68,' + Math.min(1, flash * 5) + ')'
    g.lineWidth = 2
    g.stroke()
    g.lineWidth = 1
  }
  const { flow, thrust, punch } = world.motion
  if (flow < 0.2) return
  const { x: cx, y: cy } = world.shutter.focus
  const intensity = clamp((flow - 0.2) * 0.52 + thrust * 0.36 + punch * 0.5, 0, 1.3)
  g.save()
  g.globalCompositeOperation = 'lighter'
  for (const [a, b, k] of streaks) {
    const dx = Math.cos(a * 2 * Math.PI) * width
    const dy = Math.sin(a * 2 * Math.PI) * height
    if (dy > 0 && Math.abs(dx) < Math.min(width * 0.8, height * 0.55)) continue
    const t = mod(b + race.distance * (0.011 + 0.009 * k), 1)
    const r = 0.25 + 0.54 * t * t
    const x = width * cx + dx * r
    const y = height * (1 - cy) + dy * r
    const len = intensity * (0.035 + k * 0.19) * r
    const thick = (0.3 + k * k * 1.4) * intensity
    g.globalAlpha = clamp((t - 0.14) * 0.75 * intensity, 0, 0.68)
    g.fillStyle = k < 0.7 ? '#73cbff' : '#eaffff'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + dx * len - (dy / height) * thick, y + dy * len + (dx / width) * thick)
    g.lineTo(x + dx * len + (dy / height) * thick, y + dy * len - (dx / width) * thick)
    g.fill()
  }
  g.restore()
}
function frame(ms) {
  const dt = prev ? Math.min(0.1, (ms - prev) / 1000) : 0
  prev = ms
  now += dt
  if (mode === 'home' || mode === 'courses') {
    if (!reduced) effects()
    if (!reduced && mode === 'courses')
      traceRoute($('trace'), route.points, ((now - routeStart) * 475) / track.length)
  } else if (mode === 'garage') world.renderPreview(dt, reduced)
  else if (mode === 'finish') {
    finishAge += dt
    renderFinish(dt)
  } else if (!paused && !race.finished) {
    countdown -= dt
    const n = Math.max(0, Math.ceil(countdown))
    if (n !== lastCount) {
      sound.cue(n ? 'tick' : 'go')
      lastCount = n
    }
    set('count', n || (countdown > -0.67 ? 'GO!' : ''))
    if (countdown < 0) {
      accum += Math.min(dt, -countdown)
      flash -= dt
      toast -= dt
      const state = input()
      while (accum >= 1 / 120 && !race.finished) {
        race.tick(1 / 120, state)
        accum -= 1 / 120
      }
    }
    repaint()
    if (!race.finished) {
      world.render(race, countdown, dt, reduced)
      if (countdown < 0) sound.drive(race, world.motion)
      effects()
      nameplates()
    }
  }
  requestAnimationFrame(frame)
}
toMenu()
function openLinkedCourseMenu() {
  if (!['home', 'courses'].includes(mode) || $('modal').open) return
  if (location.hash === '#courses') openCourses()
  const index = circuits.findIndex(
    ({ name }) => '#' + name.toLowerCase().replaceAll(' ', '-') === location.hash,
  )
  if (index >= 0) openCourses(index)
}
openLinkedCourseMenu()
addEventListener('hashchange', openLinkedCourseMenu)
requestAnimationFrame(frame)
