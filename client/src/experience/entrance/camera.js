import { MathUtils, PerspectiveCamera } from 'three'
import { pathAt } from './timing'

const mix = MathUtils.lerp
const ease = (a, b, x) => MathUtils.smootherstep(x, a, b)

// Original lens and dolly curves. Sample the same pose for both distance
// lookup and rendering, including the aspect-dependent start distance.
function pose(time, aspect, m) {
  const t = Math.min(time, 3.5)
  const flight = ease(2.3, 3.61, t)
  const fov = mix(45, 51, m) + flight * 16
  const z =
    Math.max(11.92, 7.6 / aspect) / (2 * Math.tan((fov * Math.PI) / 360))
  const front = mix(4.42, z, ease(0.08, 1.98, t)) - 0.49 * ease(1.45, 2.59, t)
  const dolly = mix(front, -8.42, flight)
  const x = Math.max(0, time - 3.5)
  const go = ease(0, 2.97, x)
  const depth = mix(dolly, -41, go) - 1.98 * x * Math.exp(-4 * x)
  return { t, flight, fov, dolly, x, go, depth }
}

const start = 2.29,
  rise = 2.59,
  cruise = 3.54,
  exit = 4.44,
  join = 4.8

// Match value, slope and curvature on both sides of a small handoff.
// One-sided differences keep the derivative samples outside the join.
function endpoint(fn, x, h) {
  const p = fn(x),
    q = fn(x + h),
    r = fn(x + 2 * h),
    s = fn(x + 3 * h)
  return [
    p,
    (-11 * p + 18 * q - 9 * r + 2 * s) / (6 * h),
    (2 * p - 5 * q + 4 * r - s) / (h * h),
  ]
}

function bridge(fn, left, right) {
  const span = right - left
  const [p, v, a] = endpoint(fn, left, -span / 500)
  const [q, w, b] = endpoint(fn, right, span / 500)
  return (x) => {
    const u = (x - left) / span,
      h = 1 - u
    return (
      mix(p, q, ease(0, 1, u)) +
      span * (v * u * h ** 3 * (1 + 3 * u) - w * h * u ** 3 * (1 + 3 * h)) +
      (span ** 2 * u ** 2 * h ** 2 * (a * h + b * u)) / 2
    )
  }
}

// Smooth the last Hermite clock knot for the camera alone.
const settle = bridge(pathAt, 4.84, 5.0)

// Integral of a cubic velocity curve with prescribed endpoint accelerations.
function distance(t, length, v, w, a, b) {
  const u = t / length
  return (
    v * t +
    (w - v) * length * u ** 3 * (1 - u / 2) +
    t * t * (a * (0.5 - (2 * u) / 3 + (u * u) / 4) + b * ((u * u) / 4 - u / 3))
  )
}

function buildTravel(aspect, m) {
  const forward = (s) => -pose(pathAt(s), aspect, m).depth
  const [z0, v0, a0] = endpoint(forward, start, -0.0005)
  const [z1, v1, a1] = endpoint(forward, join, 0.0005)
  const up = rise - start,
    through = cruise - rise,
    down = join - exit
  // Carry a gentle, diminishing acceleration through the near paper layers.
  // Solve for cruising speed so the final position, speed and acceleration
  // rejoin the original arrival exactly, independently of the viewport.
  const gain = 2.15,
    a = (2 * gain) / through
  const offset =
    distance(up, up, v0, -gain, a0, a) -
    (gain * through) / 3 +
    distance(down, down, 0, v1, 0, a1)
  const v = (z1 - z0 - offset) / (join - start - (up + down) / 2)
  const atRise = z0 + distance(up, up, v0, v - gain, a0, a)
  const atExit = atRise + (exit - rise) * v - (gain * through) / 3
  return (s) => {
    if (s < rise) return z0 + distance(s - start, up, v0, v - gain, a0, a)
    if (s >= exit) return atExit + distance(s - exit, down, v, v1, 0, a1)
    const remaining = Math.max(0, (cruise - s) / through)
    return atRise + v * (s - rise) - (gain * through * (1 - remaining ** 3)) / 3
  }
}

// Invert the same authored path. No frame-history dependence when scrubbing.
function atDistance(d, aspect, m) {
  let lo = pathAt(start),
    hi = pathAt(join)
  for (let i = 0; i < 46; i++) {
    const mid = (lo + hi) / 2
    if (-pose(mid, aspect, m).depth < d) lo = mid
    else hi = mid
  }
  return pose((lo + hi) / 2, aspect, m)
}

export function createCameraMotion(frame) {
  let previousAspect, travel, lens, rotation, seam
  const probe = new PerspectiveCamera()
  const open = 9.5,
    close = 6.5,
    bank = 2.6
  function prepare(aspect, m) {
    travel = buildTravel(aspect, m)
    seam = -pose(3.5, aspect, m).depth
    // Sample the original optical tracks in distance space. Ease the lens
    // gently over the approach and bridge the shorter bank reversal without
    // moving the camera off its spatial curve.
    function view(d) {
      frame(probe, atDistance(d, aspect, m), m, 1, { px: 0, py: 0 }, 0)
      probe.rotation.reorder('YXZ')
      return probe
    }
    lens = bridge((d) => view(d).fov, seam - open, seam + close)
    rotation = ['x', 'y', 'z'].map((axis) =>
      bridge((d) => view(d).rotation[axis], seam - bank, seam + bank),
    )
    previousAspect = aspect
  }

  return (cam, seconds, aspect, m, align, live) => {
    if (aspect !== previousAspect) prepare(aspect, m)
    if (seconds <= start || seconds >= join) {
      const t =
        seconds > 4.84 && seconds < 5 ? settle(seconds) : pathAt(seconds)
      frame(cam, pose(t, aspect, m), m, align, live, live.age * 0.23)
      return
    }
    const d = travel(seconds)
    frame(cam, atDistance(d, aspect, m), m, align, live, 0)
    if (d > seam - open && d < seam + close) cam.fov = lens(d)
    if (Math.abs(d - seam) < bank) {
      cam.rotation.set(rotation[0](d), rotation[1](d), rotation[2](d), 'YXZ')
    }
  }
}
