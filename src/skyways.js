// Keep the crossings in the spline itself. Each pass has its own elevation,
// with the same arc-length sampling for the race, AI, preview and minimap.
const { sin, cos, PI } = Math
function loop(start, point) {
  return Array.from({ length: 80 }, (_, i) => point(start + (i * PI) / 40))
}

export const skyways = [
  {
    title: '青馬・無限大橋',
    name: 'INFINITY',
    difficulty: 0,
    lights: ['#00ffca', '#279cff'],
    fog: 0x143952,
    skyway: 'harbour',
    clusters: [
      [-372, 40, 3, 160],
      [315, -65, 3, 205],
      [55, 475, 4, 130],
    ],
    gates: [0.2, 0.41, 0.72, 0.94],
    points: loop(-0.7, (t) => [531 * sin(t), 87 - 29 * cos(t) + 66 * sin(t), 263 * sin(2 * t)]),
  },
  {
    title: '赤柱・双環峠',
    name: 'GEMINI',
    difficulty: 1,
    lights: ['#ff8326', '#ff3266'],
    fog: 0x582744,
    skyway: 'summit',
    clusters: [
      [0, 0, 3, 79],
      [-146, 369, 3, 102],
      [165, -402, 4, 117],
    ],
    gates: [0.096, 0.36, 0.566, 0.852],
    points: [
      [-90, 38, 175],
      [90, 18, 175],
      [205, 23, 83],
      [364, 57, -88],
      [454, 90, -105],
      [526, 121, -44],
      [516, 152, 60],
      [427, 172, 113],
      [340, 162, 84],
      [199, 117, -80],
      [90, 82, -175],
      [-90, 71, -175],
      [-205, 110, -83],
      [-364, 154, 88],
      [-454, 173, 105],
      [-526, 164, 44],
      [-516, 130, -60],
      [-427, 91, -113],
      [-340, 57, -84],
      [-199, 51, 80],
    ],
  },
  {
    title: '紅磡・三葉結び',
    name: 'TREFOIL',
    difficulty: 2,
    lights: ['#ff164b', '#ffe270'],
    fog: 0x191640,
    skyway: 'festival',
    clusters: [
      [0, 54, 3, 90],
      [-375, -232, 4, 223],
      [425, -272, 4, 168],
      [0, 447, 4, 180],
    ],
    gates: [0.124, 0.36, 0.55, 0.797],
    points: loop(1.4, (t) => [
      154 * (sin(t) + 2 * sin(2 * t)),
      108 - 80 * sin(3 * t),
      132 * (cos(t) - 2 * cos(2 * t)),
    ]),
  },
  {
    title: '天空の知恵の輪',
    name: 'SKY KNOT',
    difficulty: 2,
    lights: ['#a360ff', '#00eeff'],
    fog: 0x322459,
    skyway: 'orbit',
    clusters: [
      [-360, 210, 4, 168],
      [348, -286, 4, 144],
      [-192, -357, 3, 85],
    ],
    gates: [0.079, 0.276, 0.532, 0.776],
    points: loop(2.7, (t) => {
      const wave = cos(2 * t)
      const radius = 1 + 0.44 * wave
      return [
        182 * radius * cos(3 * t),
        112 + (51 + 14 * wave) * sin(4 * t) + 51 * wave,
        152 * radius * sin(3 * t),
      ]
    }),
  },
]
