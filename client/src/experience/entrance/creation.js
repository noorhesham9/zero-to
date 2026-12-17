import source from './mark.svg?raw'
import { atelier } from './atelier'

const mix = (a, b, t) => a + (b - a) * t
const clamp = (t) => Math.min(1, Math.max(0, t))
function ease(a, b, t) {
  const u = clamp((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
const tau = 2 * Math.PI
const d = new DOMParser()
  .parseFromString(source, 'image/svg+xml')
  .querySelector('path')
  .getAttribute('d')
const sign = new Path2D(d)
const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path')
// Rejoin the visible cubic segments of the compound mark at the concealed
// crossings. The return edges come from the opposite side counter.
const outline = d.split('M403.14')[0]
const leftOuter =
  'M310.88 58.18c' +
  outline.split('-110.36-14.76')[1].split(' 41.05 ')[0] +
  'C494 1061.58 590.9 966 590.9 782.88V336.86C590.9 154 494 58.18 310.88 58.18Z'
const leftInner =
  'M310.88 188.8C258 188.8 223 203 201.26 227.04C178.3 252.49 166.81 289.04 166.81 336.76V783.01c0 47.68 11.59 84.27 34.77 109.68C224 917 258 931 310.88 931C406 931 451.7 883 451.7 783.01V336.76C451.7 237 406 188.8 310.88 188.8Z'
const rightOuter =
  'M531.02 58.18C622.8 58.18 692.4 82.46 739.86 131.05C787.32 179.62 811.05 248.25 811.05 336.86V782.87c0 88.19-23.86 156.69-71.51 205.48-47.69 48.82-117.19 73.23-208.52 73.23C348 1061.58 250.98 966 250.98 782.87V336.85C250.98 154 348 58.18 531.02 58.18Z'
const rightInner =
  'M531.02 188.8C583 188.8 618 202 640.66 227.08c22.92 25.41 34.41 62 34.41 109.68v446.21c0 47.72-11.59 84.3-34.77 109.72C618 917 583 931 531.02 931C441 931 403.14 883 403.14 782.97V336.76C403.14 237 441 188.8 531.02 188.8Z'
const frac = (x) => x - Math.floor(x)
const samples = 512
const lanes = [leftOuter, leftInner, rightOuter, rightInner].map((path) => {
  shape.setAttribute('d', path)
  const L = shape.getTotalLength()
  return Array.from({ length: samples }, (_, i) =>
    shape.getPointAtLength((L * i) / samples),
  )
})
function orbit(side, phase, lane) {
  const i = frac(phase) * samples,
    j = Math.floor(i),
    k = (j + 1) % samples
  const a = lanes[2 * side],
    b = lanes[2 * side + 1]
  return ['x', 'y'].map((axis) =>
    mix(
      mix(a[j][axis], a[k][axis], i - j),
      mix(b[j][axis], b[k][axis], i - j),
      lane,
    ),
  )
}
const items = [1, 10, 2, 7, 4, 11, 0, 5, 12, 8, 6, 13, 3, 9]
export function createArt(canvas, photo) {
  const g = canvas.getContext('2d', { alpha: true })
  let W, H, D, stock, back, grain
  function prepare(images) {
    stock = atelier(sign, photo).concat(images)
  }
  function resize() {
    const scale = Math.min(2, devicePixelRatio)
    if (W === canvas.clientWidth && H === canvas.clientHeight && D === scale)
      return
    W = canvas.clientWidth
    H = canvas.clientHeight
    D = scale
    canvas.width = Math.round(W * D)
    canvas.height = Math.round(H * D)
    g.setTransform(D, 0, 0, D, 0, 0)
    back = g.createRadialGradient(
      W * 0.51,
      H * 0.48,
      1,
      W * 0.48,
      H * 0.5,
      Math.max(W, H) * 0.68,
    )
    back.addColorStop(0, '#121829')
    back.addColorStop(0.56, '#080a11')
    back.addColorStop(1, '#030408')
    const tile = document.createElement('canvas')
    tile.width = tile.height = 192
    const c = tile.getContext('2d'),
      im = c.createImageData(192, 192)
    let seed = 340
    for (let i = 0; i < im.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647
      im.data[i] = im.data[i + 1] = im.data[i + 2] = seed % 256
      im.data[i + 3] = 10
    }
    c.putImageData(im, 0, 0)
    grain = g.createPattern(tile, 'repeat')
  }
  function glow(x, y, r, c, alpha = 1) {
    if (alpha <= 0 || r < 0.1) return
    const a = g.createRadialGradient(x, y, 0, x, y, r)
    a.addColorStop(0, c)
    a.addColorStop(0.22, c + '78')
    a.addColorStop(0.6, c + '1a')
    a.addColorStop(1, c + '00')
    g.globalAlpha = alpha
    g.fillStyle = a
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function draw(p, t, project, simple, turns) {
    resize()
    if (!W || !H) return
    const portrait = W / H < 0.95,
      unit = Math.min(H, W * 1.35),
      cx = W / 2,
      cy = H / 2
    const soon = ease(0.01, 0.46, p),
      shade = ease(0.12, 0.67, p)
    const reveal = project ? ease(0.818, 0.973, p) : 0
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, W, H)
    g.fillStyle = back
    g.fillRect(0, 0, W, H)
    if (simple) {
      glow(cx, cy, 21, '#ecf1ff', 0.36)
      g.globalAlpha = 1
      g.fillStyle = 'white'
      g.beginPath()
      g.arc(cx, cy, 1.5, 0, tau)
      g.fill()
      return
    }
    // Pinhole projection in units of one logo height. Dolly from deep space.
    const focal = H * (portrait ? 1.05 : 1.207)
    const final = (Math.max(11.92, (7.6 * H) / W) * focal) / H / 6.02 - 0.062
    const dist =
      final * (1 + 0.46 * (1 - p) + 1.85 * (1 - p) ** 2 + 19 * (1 - p) ** 12)
    const size = focal / dist
    const blend = project ? ease(0.812, 0.905, p) : 0
    const yaw = 0.68 * (1 - ease(0.14, 0.79, p)) - 0.19 * ease(0.58, 0.88, p)
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    const view = (x, y, z) => {
      const a = (x - 427.42) / 1004,
        b = (y - 559.88) / 1004
      const k = focal / Math.max(0.2, dist + a * sin - z * cos)
      const X = cx + k * (a * cos + z * sin + 0.09 * b),
        Y = cy + k * (b - 0.085 * a + 0.12 * z)
      if (!blend) return [X, Y, k]
      const v = project(x, y, z * 6.024)
      return [mix(X, v[0] * W, blend), mix(Y, v[1] * H, blend), k]
    }
    const [ox, oy] = view(427.42, 559.88, 0)
    glow(ox, oy, size * 1.55, '#102a91', 0.3 * shade)
    glow(ox, oy, size * 0.68, '#163bcb', 0.24 * shade)
    g.globalAlpha = 0.48
    g.fillStyle = grain
    g.fillRect(0, 0, W, H)
    // The paper stack has its own movement and a directional light reveal.
    if (reveal) {
      g.globalCompositeOperation = 'destination-out'
      const sweep = g.createLinearGradient(0, H, W, 0)
      for (let i = 0; i <= 12; i++)
        sweep.addColorStop(
          i / 12,
          'rgba(255,255,255,' + ease(i / 24, 0.5 + i / 24, reveal) + ')',
        )
      g.fillStyle = sweep
      g.globalAlpha = 1
      g.fillRect(0, 0, W, H)
      g.globalCompositeOperation = 'source-over'
    }
    const objects = []
    // Births are spaced in distance, so stalled downloads still admit new work.
    const step = portrait ? 0.061 : 0.046
    const newest = Math.floor(turns / step)
    const density = ease(0.34, 0.78, p)
    for (let id = newest; id > newest - Math.ceil(2.28 / step); id--) {
      const age = turns - id * step
      const i = id + 120,
        side = i % 2,
        r = frac(i * 0.618034),
        q = frac(i * 0.73984 + 0.83)
      const lane = 0.015 + 0.97 * frac(i * 0.19098)
      const phase = frac(i * (step + 0.207107) + 0.21 * side)
      const span = 0.42 + 0.35 * r
      const angle = i * 2.39996
      const far = i % 3 === 0
      const reach = far ? 0.98 + q * 2.3 : 2.35 + 3 * r
      const life = ease(0, 0.085, age) * (1 - ease(1.92, 2.27, age))
      if (life < 0.002) continue
      // Every exposure samples the same 3D trajectory as its moving head.
      function point(u) {
        const a = phase + u
        const [x, y] = orbit(side, a, lane)
        const loose = (1 - ease(0, span, u)) ** 1.45
        const theta = angle + 1.4 * (u / span)
        const z =
          loose * (far ? -3.9 : 1.12 * q) +
          0.18 * Math.sin(a * tau + i) * (1 - density)
        return view(
          x + 1004 * loose * reach * Math.cos(theta),
          y + 1004 * loose * reach * Math.sin(theta),
          z,
        )
      }
      const [x, y, k] = point(age)
      const incoming = 1 - ease(0.04, span, age)
      const length = Math.min(
        unit * (portrait ? 0.086 : 0.09),
        k * (0.062 + 0.116 * r) * (1 + incoming * 1.66) * (1 - 0.66 * density),
      )
      const alpha =
        (1 - incoming * ease(0.79, 0.905, p)) *
        life *
        (0.24 + 0.76 * soon) *
        (0.62 + 0.38 * q) *
        (1 - 0.2 * incoming)
      const gain = ease(0.24, 0.7, p) * ease(span - 0.07, span + 0.23, age)
      const exposure = Math.min(
        Math.max(0.001, age - span + 0.073),
        0.014 + 0.67 * density ** 2,
      )
      if (gain > 0) {
        const n = Math.ceil(exposure * 148)
        const coords = [[x, y]]
        for (let j = 1; j <= n; j++)
          coords.push(point(age - (exposure * j) / n))
        g.lineJoin = 'round'
        g.lineCap = 'round'
        g.globalCompositeOperation = 'lighter'
        for (let band = 0; band < 6; band++) {
          const first = Math.floor((n * band) / 6),
            last = Math.floor((n * (band + 1)) / 6)
          g.beginPath()
          for (let j = first; j <= last; j++)
            g.lineTo(coords[j][0], coords[j][1])
          const power =
            gain * life * (1 - ease(0.878, 0.977, p)) * (1 - band / 6)
          g.globalAlpha = power * 0.21
          g.strokeStyle = '#123dff'
          g.lineWidth = 1 + size * 0.013
          g.stroke()
          g.globalAlpha = power * 0.88
          g.strokeStyle =
            band === 0 ? '#638fff' : band < 3 ? '#164fff' : '#0c32db'
          g.lineWidth = Math.max(0.65, size * (0.002 + 0.0026 * q))
          g.stroke()
        }
        g.globalCompositeOperation = 'source-over'
      }
      objects.push({
        x,
        y,
        k,
        i,
        length,
        alpha,
        angle:
          0.56 * Math.sin(i + t * 0.75) + 0.37 * Math.sin(tau * (phase + age)),
      })
    }
    objects.sort((a, b) => a.k - b.k)
    for (const { x, y, i, length, alpha, angle } of objects) {
      const img = stock?.[items[i % items.length]]
      const L = Math.max(0.95, length)
      g.save()
      g.translate(x, y)
      g.rotate(angle)
      g.transform(
        0.79 + 0.21 * Math.cos(t + i),
        0.1 * Math.sin(i),
        0.21 * Math.sin(i + t),
        1,
        0,
        0,
      )
      g.globalAlpha = alpha * (1 - ease(0.9, 0.985, p))
      if (img) {
        const w = (L * img.width) / Math.max(img.width, img.height),
          h = (w * img.height) / img.width
        g.drawImage(img, -w / 2, -h / 2, w, h)
        if (![1, 4, 8].includes(items[i % items.length])) {
          const light = g.createLinearGradient(-w / 2, 0, w / 2, h * 0.2)
          light.addColorStop(0, '#d5e4ff77')
          light.addColorStop(0.43, '#ffffff00')
          light.addColorStop(1, '#06134c70')
          g.fillStyle = light
          g.fillRect(-w / 2, -h / 2, w, h)
          g.fillStyle = '#dfedff99'
          g.fillRect(-w / 2, -h / 2, 0.65, h)
        }
      } else {
        g.fillStyle = '#cdd7ef'
        g.fillRect(-L / 2, -L * 0.32, L, L * 0.64)
      }
      g.restore()
    }
    const life = 1 - ease(0.82, 0.96, p),
      breath = 1 + 0.08 * Math.sin(t * 3)
    const radius = (1.35 + unit * (0.002 * soon + 0.006 * shade)) * breath
    const hue =
      'rgb(' +
      Math.round(255 - 206 * shade) +
      ',' +
      Math.round(255 - 170 * shade) +
      ',255)'
    g.globalCompositeOperation = 'lighter'
    glow(
      ox,
      oy,
      radius * 16,
      '#cadbff',
      (0.25 + 0.21 * soon) * (1 - shade) * life,
    )
    glow(ox, oy, radius * 15, '#254cff', shade * 0.68 * life)
    glow(ox, oy, radius * 4.4, '#9abaff', 0.62 * life)
    g.globalAlpha = life
    const marble = g.createRadialGradient(
      ox - radius * 0.3,
      oy - radius * 0.32,
      0,
      ox,
      oy,
      radius,
    )
    marble.addColorStop(0, '#ffffff')
    marble.addColorStop(0.47, hue)
    marble.addColorStop(1, hue)
    g.globalCompositeOperation = 'source-over'
    g.fillStyle = marble
    g.beginPath()
    g.arc(ox, oy, radius, 0, tau)
    g.fill()
    g.globalAlpha = 1
  }
  return { prepare, draw }
}
