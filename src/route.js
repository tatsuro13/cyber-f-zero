// Draw the same banked centerline as the race. Cache the static projection
// so the only thing that needs repainting at speed is the pilot's light.
export function courseProjection(track, w, h) {
  const [cx, cz] = track.mapCenter
  const stacked = Boolean(track.spec.skyway)
  const pitch = 0.59
  const rise = stacked ? 0.44 : 1
  const points = track.frames.map(({ p }) => ({
    x: p.x - cx - (p.z - cz) * 0.23,
    y: (p.z - cz) * pitch - p.y * rise,
    altitude: p.y,
  }))
  const range = (key) => {
    const values = points.map((p) => p[key])
    return [Math.min(...values), Math.max(...values)]
  }
  const [left, right] = range('x'),
    [top, bottom] = range('y'),
    [lo, hi] = range('altitude')
  // Include the projected shadow on the ground when fitting a high viaduct.
  const floor = stacked ? Math.max(...points.map((p) => p.y + (p.altitude - lo) * rise)) : bottom
  const k = Math.min((w - 152) / (right - left), (h - 114) / (floor - top))
  return {
    relief: hi - lo,
    points: points.map((p) => ({
      x: w * 0.5 + (p.x - (left + right) * 0.5) * k,
      y: h * 0.49 + (p.y - (top + floor) * 0.5) * k,
      lift: 20 + (p.altitude - lo) * rise * k,
    })),
  }
}

export function drawRoute(canvas, track) {
  const { width: w, height: h } = canvas
  const ctx = canvas.getContext('2d')
  const projection = courseProjection(track, w, h)
  const { points } = projection
  const road = new Path2D(),
    floor = new Path2D()
  for (const p of points) {
    road.lineTo(p.x, p.y)
    floor.lineTo(p.x, p.y + p.lift)
  }
  road.closePath()
  floor.closePath()

  ctx.clearRect(0, 0, w, h)
  ctx.save()
  ctx.lineJoin = 'round'
  const stroke = (path, color, width) => {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke(path)
  }
  // Slanted engineering grid with a soft edge.
  const grid = new Path2D()
  for (let x = -60; x < w + 300; x += 54) {
    grid.moveTo(x, 0)
    grid.lineTo(x - (h * 0.23) / 0.59, h)
  }
  for (let y = 24; y < h; y += 27) {
    grid.moveTo(0, y)
    grid.lineTo(w, y)
  }
  const fade = ctx.createRadialGradient(430, 210, 32, 430, 210, 432)
  fade.addColorStop(0, '#1c1c1960')
  fade.addColorStop(1, '#1c1c190a')
  stroke(grid, fade, 1.35)
  ctx.fillStyle = '#2824240a'
  ctx.fill(floor)
  stroke(floor, '#2824247a', 2)

  const posts = new Path2D()
  for (let i = 0; i < points.length; i += 5) {
    const { x, y, lift } = points[i]
    posts.moveTo(x, y)
    posts.lineTo(x, y + lift)
  }
  stroke(posts, '#141411a3', 1.7)
  ctx.translate(0, 6)
  stroke(road, '#141411', 22)
  stroke(road, '#f2f1ec', 16)
  ctx.translate(0, -6)
  stroke(road, '#141411', 20)
  if (track.spec.skyway) {
    // Paint short sections back-to-front. The light verge separates each
    // overpass from the road underneath, even on the tightest knot.
    const at = (i) => points[(i + points.length) % points.length]
    const sections = []
    for (let i = 0; i < points.length; i += 4) sections.push(i)
    sections.sort((a, b) => at(a).lift - at(b).lift)
    for (const i of sections) {
      const pass = new Path2D()
      for (let j = i - 4; j <= i + 4; j++) pass.lineTo(at(j).x, at(j).y)
      stroke(pass, '#f1f0e9', 28)
      stroke(pass, '#141411', 18)
    }
  }
  const start = points[0]
  ctx.translate(start.x, start.y)
  ctx.fillStyle = '#ff561b'
  ctx.beginPath()
  ctx.arc(0, 0, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = 'white'
  ctx.stroke()
  ctx.fillStyle = '#141411'
  ctx.fillRect(-4, -68, 8, 58)
  ctx.fillStyle = '#fff'
  ctx.fillRect(-1, -64, 3, 52)
  ctx.transform(-1, -0.08, 0, 1, 0, -68)
  ctx.fillRect(-2, -2, 54, 34)
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 5; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#141411' : 'white'
      ctx.fillRect(10 * x, 10 * y, 10, 10)
    }
  ctx.restore()
  return projection
}

export function traceRoute(canvas, points, progress) {
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const n = points.length,
    i = Math.floor((progress % 1) * n)
  const { x, y } = points[i]
  ctx.save()
  const length = Math.floor(n * 0.11)
  ctx.lineWidth = 9
  ctx.lineCap = 'round'
  for (let j = length; j > 0; j -= 2) {
    const p = points[(i - j + n) % n],
      q = points[(i - j + 2 + n) % n]
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
    ctx.lineTo(q.x, q.y)
    ctx.strokeStyle = 'rgba(255,86,27,' + (1 - j / length) + ')'
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(x, y, 12, 0, 2 * Math.PI)
  ctx.lineWidth = 7
  ctx.strokeStyle = '#ff561b'
  ctx.stroke()
  ctx.fillStyle = 'white'
  ctx.fill()
  ctx.restore()
}
