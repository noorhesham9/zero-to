import * as T from 'three'
import { contours } from './paper'
import frag from './dimension.frag?raw'

const V = T.Vector3
const ease = (a, b, t) => T.MathUtils.smootherstep(t, a, b)
const mix = T.MathUtils.lerp

// Broad ribbons are ruled surfaces along a spatial spline. Each station
// carries a twist, half-width and camber in addition to its centre.
function ribbon(stations, steps = 180) {
  const curve = new T.CatmullRomCurve3(
    stations.map((s) => new V(...s)),
    false,
    'catmullrom',
    0.43,
  )
  const shape = new T.CatmullRomCurve3(
    stations.map((s) => new V(...s.slice(3))),
    false,
    'catmullrom',
    0.43,
  )
  const g = new T.PlaneGeometry(1, 1, steps, 14)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      v = p.getY(i) * 2
    const pt = curve.getPoint(u),
      dir = curve.getTangent(u)
    const { x: angle, y: w, z: bow } = shape.getPoint(u)
    const across = new V(0, 1, 0)
      .cross(dir)
      .normalize()
      .applyAxisAngle(dir, angle)
    pt.addScaledVector(across, w * v).addScaledVector(
      dir.cross(across),
      bow * (1 - v * v),
    )
    p.setXYZ(i, pt.x, pt.y, pt.z)
  }
  g.computeVertexNormals()
  return g
}

export function dimension(u) {
  const root = new T.Group(),
    vault = new T.Group(),
    moving = [],
    materials = new Map()
  root.add(vault)
  function add(geometry, kind, layer = 0, owner = root) {
    const key = [kind, layer].join('/')
    if (!materials.has(key))
      materials.set(
        key,
        new T.ShaderMaterial({
          side: T.DoubleSide,
          uniforms: { ...u, kind: { value: kind }, layer: { value: layer } },
          vertexShader: `
     varying vec3 vP,vN,vL; varying vec2 vUv;
     void main(){
       vUv=uv;vL=position;
       vP=(modelMatrix*vec4(position,1.)).xyz;
       vN=normalize(transpose(inverse(mat3(modelMatrix)))*normal);
       gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
     }`,
          fragmentShader: frag,
        }),
      )
    const mesh = new T.Mesh(geometry, materials.get(key))
    owner.add(mesh)
    return mesh
  }
  const sky = add(new T.PlaneGeometry(1100, 650), 0)
  sky.position.z = -245
  sky.renderOrder = 100
  const water = add(new T.PlaneGeometry(650, 275), 1)
  water.position.set(0, -3.245, -187.5)
  water.rotation.x = -Math.PI / 2
  // The SVG section grows laterally into a folded headland. Its lower
  // edge runs below the waterline and the three cuts admit the sky.
  // Only the destination bends the section into the ground. Resample
  // straight segments first so the new die follows a continuous curve.
  function bend(points) {
    const result = []
    points.forEach((p, i) => {
      const next = points[(i + 1) % points.length]
      const count = Math.ceil(p.distanceTo(next) * 18)
      for (let j = 0; j < count; j++) {
        const v = p.clone().lerp(next, j / count)
        const k = 1 - ease(-1.14, 1.91, v.y)
        v.x = v.x * (0.96 + 0.84 * k * k) - 1.16 * k * k + 0.42 * (1 - k)
        result.push(v)
      }
    })
    return result
  }
  const profile = new T.Shape(bend(contours[0]))
  for (const hole of contours.slice(1))
    profile.holes.push(new T.Path(bend(hole)))
  const plate = new T.ExtrudeGeometry(profile, {
    depth: 0.052,
    bevelSegments: 2,
    bevelThickness: 0.014,
    bevelSize: 0.013,
  })
  const ribs = []
  for (let i = 0; i < 38; i++) {
    const a = i / 37
    const p = add(
      plate,
      i === 17 || i === 6
        ? 5
        : i === 1 || i === 25
          ? 3
          : i >= 26 || (i > 8 && i < 17)
            ? 4
            : 2,
      a,
      vault,
    )
    ribs.push(p)
  }
  // Shells of cut paper cascade off the vault on two different scales.
  function book(points, n, offset, fall, style = 4) {
    const geo = ribbon(points)
    for (let i = 0; i < n; i++) {
      let a = i / n
      const strip = add(geo, i === n - 3 ? 5 : i === n - 1 ? 3 : style, a)
      strip.position.set(0, offset * i, fall * i)
      moving.push({ strip, y: offset * i, a })
    }
  }
  book(
    [
      [-88, 12, -127, 0.3, 14, 2],
      [-44, 5, -102, 0.1, 11, 0.3],
      [-27, 7, -94, 0.24, 5, 2],
      [-10, 1, -91, 0.7, 5, 1],
      [13, -2, -91, -0.3, 9, 1],
      [56, 14, -132, -0.7, 14, 2],
    ],
    18,
    -0.48,
    0.5,
    6,
  )
  book(
    [
      [-88, 16, -84, -0.4, 12, 2],
      [-41, 9, -78, -0.33, 7, 0.8],
      [-27, 2, -71, 0.4, 6, 1],
      [-10, -1, -67, 0.23, 3, 0.45],
      [10, -5, -70, 0.4, 2, 0.4],
      [35, -9, -94, 0.52, 5, 1],
    ],
    21,
    -0.37,
    0.2,
    2,
  )
  book(
    [
      [-23, -9, -61, 0.7, 1, 0.3],
      [5, -6, -62, 0.03, 3, 0.22],
      [20, 0.34, -61, -0.38, 4, 0.4],
      [29, 7, -60, -0.25, 7, 1],
      [42, 22, -51, 0.1, 11, 1.4],
      [67, 5, -54, 0.75, 10, 3],
    ],
    24,
    -0.44,
    0.15,
  )
  book(
    [
      [-36, 24, -56, -0.8, 8, 1],
      [-21, 6, -56, -0.8, 6, 0.5],
      [-15, 1.2, -56, -0.7, 3, 1],
      [-9, -1.7, -55, -0.4, 2, 0.4],
      [-2, -4, -53, 0.3, 3, 0.4],
      [9, -7, -58, 0.8, 2, 0.3],
    ],
    16,
    -0.29,
    0.13,
    6,
  )
  book(
    [
      [1, -6, -54, -0.3, 1, 0.2],
      [9, -3.4, -54, -0.32, 1, 0.2],
      [14, 2, -54, -0.49, 2, 0.3],
      [25, 11, -48, -0.42, 3, 1],
      [41, 26, -42, 0.3, 6, 1],
    ],
    14,
    -0.31,
    0.14,
    2,
  )
  // A long polished strip turns from a hairline into a mirrored sail.
  const sweep = ribbon([
    [-42, 4, -89, -0.7, 1, 0.25],
    [-9, 0.1, -72, -0.3, 0.54, 0.24],
    [8, 1.2, -66, -0.45, 0.8, 0.26],
    [21, 6.3, -64, -0.91, 1.25, 0.35],
    [29, 17, -70, -0.67, 1.72, 0.74],
    [21, 29, -78, 0.26, 1.28, 0.4],
    [3, 25, -83, 0.6, 0.74, 0.26],
    [-15, 10, -90, 0.85, 0.31, 0.1],
    [-33, 6, -92, 1, 0.1, 0.06],
  ])
  const silver = add(sweep, 3)
  const trace = add(sweep, 5)
  trace.scale.set(1.008, 1.006, 0.995)
  trace.position.y = 0.48
  const glass = add(
    ribbon([
      [-42, 62, -58, -0.5, 3, 0.7],
      [-26, 25, -61, 0.6, 3, 1],
      [-21, 13, -67, -0.6, 2, 0.9],
      [-15, 5, -68, -0.82, 1, 0.4],
      [-2, -2, -64, 0.2, 0.8, 0.4],
      [10, -3, -60, 0.47, 1, 0.2],
      [31, 4, -56, 1.32, 2, 0.5],
    ]),
    7,
  )
  // Distant banks repeat the cut at atmospheric scale.
  for (let i = 0; i < 13; i++) {
    let o = add(plate, 6, i / 13)
    o.scale.set(6, 6, 4)
    o.position.set(-51 + i * 1.52, -7 + Math.sin(i * 0.25) * 3, -135 - i)
    o.rotation.z = -0.55 + i * 0.054
  }
  function continueCamera(cam, m, { px, py }, drift, { x, go, depth }) {
    const arrive = ease(1.18, 3.1, x)
    const base = cam.position.clone(),
      direction = cam.getWorldDirection(new V())
    // Continue in the same camera, starting with the intro's last heading.
    const pan = arrive * (px * 1.94 + 0.31 * Math.sin(drift))
    const lift = arrive * (py * 0.74 + 0.18 * Math.sin(drift * 1.41))
    cam.position.set(
      mix(base.x, 0, go) + pan + 0.55 * Math.sin(go * Math.PI),
      mix(base.y, mix(3.65, 2.7, m), arrive) + lift,
      depth,
    )
    const fov = mix(54, 65, m)
    cam.fov = mix(cam.fov, fov, arrive)
    const final = new V(
      mix(0, 11.6, m) + pan * 0.28,
      mix(7.18, 6.25, m) + lift * 0.27,
      -78,
    )
    const dir = final.sub(cam.position).normalize()
    direction.lerp(dir, ease(0.15, 2.75, x)).normalize()
    cam.lookAt(cam.position.clone().add(direction))
    cam.rotateZ(
      mix(0.076, 0.019, m) * (1 - ease(0, 2.9, x)) -
        0.19 * Math.sin(go * Math.PI),
    )
    cam.near = mix(0.025, 0.16, go)
  }
  function update(time, cam, m, aspect, live) {
    const { age, hold } = live
    const drift = age * 0.23
    u.age.value = age
    u.pulse.value = hold
    u.outside.value = ease(0.04, 1.54, Math.max(0, time - 3.5))
    root.visible = time > 3.5
    if (!root.visible) return
    cam.far = 390
    vault.position.set(
      mix(Math.min(15, aspect * 7.5), 11.7, m),
      -0.91,
      -77 - m * 7,
    )
    for (let i = 0; i < ribs.length; i++) {
      const a = i / 37,
        p = ribs[i]
      p.position.set(
        34 * a - 10 * a * a,
        6.35 * Math.sin(a * 5.35) - 4.3 * a * a,
        -20 * a,
      )
      p.scale.setScalar(4.46 + 0.32 * Math.sin(a * 4))
      p.rotation.set(
        0,
        0,
        -0.035 - a * 0.69 + Math.sin(drift + a * 4) * 0.023 - a * hold * 0.65,
      )
      p.position.y += a * hold * 7
    }
    silver.position.y = Math.sin(drift * 1.75) * 0.47 + hold * 2
    trace.position.y = silver.position.y + 0.81
    glass.position.y = -2.45 + Math.sin(drift * 1.67) * 0.32
    moving.forEach(({ strip, a, y }) => {
      strip.position.y = y + Math.sin(drift * 1.3 + a) * 0.16 - a * hold * 2
    })
  }
  return {
    root,
    water,
    continueCamera,
    update,
    dispose() {
      materials.forEach((m) => m.dispose())
    },
  }
}
