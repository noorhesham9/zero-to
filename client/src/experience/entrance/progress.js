// Cinematic distance reserves more screen time for the architectural reveal.
// The mapping and its inverse never depend on the resource arrival rate.
const path = p => p + 0.32 * p ** 6
function invert(x) {
  let p = Math.min(1, x)
  for (let i = 0; i < 6; i++)
    p -= (path(p) - x) / (1 + 1.92 * p ** 5)
  return p
}

const hz = 240
const span = 48
const speed = 0.24
export function createProgress() {
  // Two cascaded 200 ms moving averages give a triangular velocity filter.
  // Its weights are positive, so a monotone bounded input cannot overshoot.
  const ramp = new Float64Array(span)
  const eased = new Float64Array(span)
  let head = 0, cursor = 0, carry = 0, previous = 0, current = 0, visual = 0
  function step(goal) {
    cursor = Math.min(goal, cursor + speed / hz)
    ramp[head] = cursor
    let first = 0
    for (const v of ramp) first += v
    eased[head] = first / span
    let second = 0
    for (const v of eased) second += v
    previous = current
    current = second / span
    head = (head + 1) % span
  }
  return (actual, dt) => {
    // Do not seek past unseen shots after a blocked main thread.
    carry += Math.min(Math.max(dt, 0), 0.05) * hz
    const goal = path(actual)
    while (carry >= 1) {
      step(goal)
      carry--
    }
    const distance = previous + (current - previous) * carry
    const next = goal - distance < 1e-12 ? actual : invert(distance)
    visual = Math.max(visual, Math.min(actual, next))
    return visual
  }
}
