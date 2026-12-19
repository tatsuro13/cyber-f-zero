// Fractions along the racing line. Storefronts, their buildings and cables
// share these boundaries, keeping the approaches to the vistas clear.
const blocks = [
  [
    [0, 0.082, 'neon'],
    [0.082, 0.147, 'market'],
    [0.35, 0.39, 'arcade', 1],
    [0.39, 0.438, 'arcade'],
    [0.586, 0.618, 'neon', -1],
    [0.618, 0.695, 'market'],
    [0.94, 0.974, 'arcade', 1],
    [0.974, 1, 'neon'],
  ],
  [
    [0.36, 0.427, 'pier', 1],
    [0.64, 0.702, 'pier', -1],
    [0.678, 0.724, 'pier', 1],
  ],
  [
    [0.414, 0.474, 'station', 1],
    [0.887, 0.947, 'station', -1],
    [0.914, 0.962, 'station', 1],
  ],
  [
    [0, 0.033, 'machiya', -1],
    [0, 0.019, 'machiya', 1],
    [0.198, 0.256, 'riverside', -1],
    [0.618, 0.68, 'castle'],
    [0.68, 0.716, 'castle', 1],
    [0.955, 1, 'machiya'],
  ],
]
export function district(index, fraction, side) {
  const block = blocks[index]?.find(
    ([from, to, , edge]) => fraction >= from && fraction < to && (!edge || side === edge),
  )
  return block?.[2]
}

// The second field selects the destination in the wayfinding atlas.
export const crossings = [
  [
    [0.077, 0],
    [0.403, 1],
    [0.626, 2],
  ],
  [
    [0.384, 1],
    [0.688, 2],
  ],
  [
    [0.438, 0],
    [0.928, 3],
  ],
  [],
]
