// One editorial clock. Values in the middle column are positions along
// the existing authored camera path, not additional playback timers.
// Cubic Hermite tangents carry velocity through each editorial beat.
export const end = 5.5
export const corridor = 3.18
const cues = [
  // seconds, path coordinate, incoming / outgoing slope
  [0, 0, 0.95],
  [0.78, 0.84, 1.12], // leaves open
  [1.65, 1.83, 1.02], // the cuts register
  [2.29, 2.45, 1.06], // dwell on the Core
  [corridor, 3.5, 1.23], // corridor
  [4.28, 5.06, 1.34], // cross the last sheet
  [4.92, 5.89, 1.19], // typography
  [end, 6.6, 1.12], // settled camera
]
export function pathAt(t) {
  for (let i = 1; i < cues.length; i++) {
    const [b, y, v] = cues[i]
    if (t > b) continue
    const [a, x, u] = cues[i - 1]
    const h = b - a,
      s = (t - a) / h
    return (
      x +
      (y - x) * s * s * (3 - 2 * s) +
      h * s * (1 - s) * ((1 - s) * u - s * v)
    )
  }
  return cues.at(-1)[1]
}
