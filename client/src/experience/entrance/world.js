import { destination } from './destination'
import { createCameraMotion } from './camera'
import { pathAt } from './timing'
import * as T from 'three'
import { studio, contours } from './paper'
const ivory = [1, 0.903, 0.794],
  orange = [1, 0.246, 0.046],
  blue = [0.105, 0.222, 1],
  night = [0.038, 0.045, 0.11]
const extrude = (s, depth = 0.047) =>
  new T.ExtrudeGeometry(s, {
    depth,
    bevelSegments: 2,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    curveSegments: 16,
  })
function aperture(i) {
  const w = 5.42 + i * 0.3
  const s = new T.Shape(
    [
      [-w, -3.38],
      [w, -3.38],
      [w, 5.22],
      [-w, 5.22],
    ].map(([x, y]) => new T.Vector2(x, y)),
  )
  s.holes.push(
    new T.Path(
      contours[0].map((v) => v.clone().multiplyScalar(Math.pow(0.943, i))),
    ),
  )
  for (let side of [-1, 1]) {
    let slot = new T.Path(),
      x = side * 3.63
    slot.absarc(x, 1.53, 0.48, Math.PI, 0, true)
    slot.absarc(x, -2.55, 0.48, 0, -Math.PI, true)
    slot.closePath()
    s.holes.push(slot)
  }
  return extrude(s, i === 0 ? 0.09 : 0.048)
}
// A loose page lifts off the printed lower sheet and casts a long curl shadow.
function fold(index) {
  const g = new T.PlaneGeometry(1, 1, 120, 18)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) + 0.5,
      x = 26 * p.getX(i)
    const u = Math.max(x - 1.64 + v * 1.34 - index * 0.86, 0)
    const z = 0.36 + (0.93 - v) * (0.33 + Math.max(0, x) * 0.137)
    const y =
      -2.99 - 0.061 * index + 0.251 * u * u + 0.085 * Math.cos(x + v) - 0.12 * z
    p.setXYZ(i, x, y, z)
  }
  g.computeVertexNormals()
  return g
}
function leaf(index) {
  const sheet = new T.PlaneGeometry(1, 1, 112, 40)
  const p = sheet.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) * 26,
      v = p.getY(i) + 0.5
    let rise = Math.max(0, x - 3.37 + v * 1.32 - index * 0.96)
    p.setXYZ(
      i,
      x,
      -3.04 -
        index * 0.116 -
        1.72 * Math.max(0, 0.69 - v) +
        0.115 * Math.sin(0.66 * x + 2 * v) +
        0.29 * rise ** 2,
      4.65 - 6.65 * v + index * 0.15,
    )
  }
  sheet.computeVertexNormals()
  return sheet
}
const ease = (a, b, x) => T.MathUtils.smootherstep(x, a, b)
const mix = T.MathUtils.lerp
// Yield between expensive batches without changing any vertex or material.
export async function createWorld(pano) {
  let start=performance.now()
  const breathe=async()=>{
    if(performance.now()-start<7)return
    await new Promise(requestAnimationFrame)
    start=performance.now()
  }
  const group = new T.Group(),
    { u, material, dispose } = await studio(pano,breathe)
  await breathe()
  const beyond = destination(u)
  await breathe()
  const mirror = new T.WebGLRenderTarget(900, 512, { samples: 2 })
  const reflection = new T.PerspectiveCamera()
  const entrance = new T.Group()
  group.add(entrance, beyond.root)
  function mesh(geom, mat, parent = entrance) {
    const obj = new T.Mesh(geom, mat)
    parent.add(obj)
    return obj
  }
  // Orthographic key light, sampled in the paper shader for soft contact shadows.
  const eye = new T.OrthographicCamera(-12, 12, 12, -12, 0.1, 64)
  const shadow = new T.WebGLRenderTarget(2048, 2048)
  shadow.depthTexture = new T.DepthTexture(2048, 2048, T.UnsignedIntType)
  const depthMaterial = new T.MeshDepthMaterial({ side: T.DoubleSide })

  u.shadowTex.value = shadow.depthTexture
  const layers = []
  const plugs = contours.slice(1).map((c) => extrude(new T.Shape(c), 0.085))
  for (let i = 0; i < 15; i++) {
    const parent = new T.Group()
    entrance.add(parent)
    const mat = i ? material(blue, 4, i) : material(ivory, 1)
    const wall = mesh(aperture(i), mat, parent)
    const counters = plugs.map((geo, k) =>
      mesh(geo, material(i ? blue : ivory, i ? 4 : k === 0 ? 7 : 0, i), parent),
    )
    // The edges are separate signatures in the bound stack.
    for (let side of [-1, 1]) {
      const edge = mesh(
        new T.BoxGeometry(1.72, 8.6, 0.064),
        material(i % 5 === 2 ? orange : ivory, 0, i),
        parent,
      )
      edge.visible = i !== 0
      edge.position.set(side * (5.42 + i * 0.3 + 0.8), 0.92, 0.09)
      edge.rotation.y = side * 0.23
    }
    parent.renderOrder = i + 1
    layers.push({ parent, counters, wall })
    await breathe()
  }
  const curls = [ivory, orange].map((color, i) =>
    mesh(fold(i), material(color, 3)),
  )
  const leaves = [ivory, orange, ivory].map((color, i) =>
    mesh(leaf(i), material(color, i ? 3 : 2)),
  )
  // The foreground leaves peel out of frame as the camera retreats from the gutter.
  const curtains = []
  for (let j = 0; j < 7; j++) {
    const geo = new T.PlaneGeometry(5, 14, 74, 20)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i)
      p.setZ(i, 0.39 * Math.sin(x * 1.12 + y * 0.26) + 0.038 * y * y)
    }
    geo.computeVertexNormals()
    curtains.push(
      mesh(
        geo,
        material([ivory, ivory, orange, ivory, blue, ivory, ivory][j], 3),
      ),
    )
  }
  // An open fan of paper vaults past the last cut. Same camera and lights.
  for (let j = 0; j < 23; j++) {
    const s = new T.Shape()
    s.moveTo(-24, -13)
    s.lineTo(-24, 16)
    s.lineTo(24, 16)
    s.lineTo(24, -13)
    s.closePath()
    const h = new T.Path(),
      r = 3.6
    h.moveTo(-r, -11)
    h.lineTo(-r, 1.2)
    h.absarc(0, 1.2, r, Math.PI, 0, true)
    h.lineTo(r, -11)
    h.closePath()
    s.holes.push(h)
    const portal = mesh(
      extrude(s, 0.095),
      material(
        j === 5 || j === 18 ? orange : j < 5 ? blue : j < 12 ? ivory : blue,
        5,
        j,
      ),
    )
    portal.renderOrder = 20 + j
    portal.position.set(Math.sin(j * 0.34) * 1.2, -0.33, -9.3 - j * 0.92)
    portal.rotation.z = 0.065 * j - 0.38
    await breathe()
  }
  const floor = mesh(new T.PlaneGeometry(60, 30.5), material(night, 6))
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, -3.24, -15.25) // ends with the last sheet, where the hero's own floor begins
  const moveCamera = createCameraMotion((cam, pose, m, align) => {
    cam.fov = pose.fov
    const x =
      -0.92 * (1 - align) -
      4.45 * Math.sin(Math.PI * align) -
      mix(3.65, 0.13, m) * align * (1 - ease(2.12, 2.94, pose.t)) -
      0.02 * pose.flight
    cam.position.set(
      x,
      1.23 + 0.24 * align + 0.4 * Math.sin(align * Math.PI) - 1.37 * pose.flight,
      pose.dolly,
    )
    cam.lookAt(
      mix(-2.45, mix(-0.43, 0, m), align) + 0.36 * pose.flight,
      mix(0.03, 0.18, align) - 0.035 * ease(2.32, 2.94, pose.t),
      -2 * pose.flight - 8.8 * ease(2.59, 3.39, pose.t),
    )
    cam.rotateZ(
      -0.31 * (1 - align) +
        mix(0.076, 0.019, m) * align -
        0.2 * Math.sin(pose.flight * Math.PI),
    )
    cam.near = 0.025
    cam.far = 85
    if (pose.x > 0) beyond.continueCamera(cam, m, pose)
  })

  function update(seconds, cam, aspect, gl, scene, build = 1) {
    const time = pathAt(seconds)
    const t = Math.min(3.5, time)
    entrance.visible = time < 6.38
    const m = 1 - ease(0.62, 1.27, aspect)
    u.portrait.value = m
    const lit = 0.018 + 0.47 * ease(0, 0.54, t) + 0.512 * ease(0.39, 1.18, t)
    u.clock.value = t
    u.sun.value = lit
    const align = ease(0.37, 2.07, t),
      flight = ease(2.3, 3.61, t)
    for (let i = 0; i < layers.length; i++) {
      const { parent, counters } = layers[i]
      const peel = ease(2.31 + i * 0.022, 2.97 + i * 0.021, t)
      const lost = 1 - ease(0.6 + i * 0.018, 1.97 + i * 0.005, t)
      parent.position.set(lost * Math.sin(i * 0.7) * 1.9, 0, -i * 0.374)
      parent.rotation.z = lost * (0.065 * i - 0.21)
      if (build < 1) {
        // The stack seats from back to front, keeping the central cut registered.
        const loose = 1 - ease(.815 - i*.004, .988 - i*.004, build)
        parent.position.z -= loose * (0.35 + i*.08)
        parent.position.x -= loose * i*.07
        parent.rotation.z -= loose * (.012+i*.007)
      }
      counters.forEach((c, j) => {
        const side = j === 1 ? -1 : 1
        c.scale.setScalar(j === 0 ? 1 : 1 - i * 0.063)
        c.position.set(
          j === 0 ? 0 : side * (lost * 1.68 + peel * 1.46),
          j === 0 ? -0.92 * lost - 5.6 * peel : lost * side,
          -0.116,
        )
        if (i && j === 0) c.visible = false
      })
    }
    curtains.forEach((c, i) => {
      const side = i % 2 ? 1 : -1
      const a = ease(0.05 + i * 0.119, 1.31 + i * 0.112, t)
      c.position.set(side * (2.18 + i * 0.13 + 19.6 * a), 0.5, 3.65 - i * 0.349)
      c.renderOrder = -10 + i
      c.rotation.set(
        0,
        side * (0.52 - 0.24 * a),
        side * (0.07 * i - 0.39 + 0.18 * a),
      )
    })
    curls.forEach((c, i) => {
      c.position.set(
        0.51 * m + 0.18 * (1 - align),
        -0.28 * (1 - align) - 1.24 * flight,
        0.09 * i,
      )
    })
    const foldIn = 1 - ease(.87, 1, build)
    curls.forEach((c, i) => {
      c.position.x += foldIn * (2.1 + i*.28)
      c.position.y -= foldIn * (.65 + i*.08)
    })
    leaves.forEach((c, i) => {
      c.position.y = -0.92 * (1 - align) - 1.1 * flight - foldIn*(.7+.12*i)
      c.position.x = i * 0.02 - 0.87 * (1 - align)
    })
    moveCamera(cam, seconds, aspect, m, align)
    // Extend the entrance camera backwards along its viewing axis only before registration.
    if (build >= .79 && build < 1 && seconds === 2)
      cam.translateZ(cam.position.z * ((1-build)*.46 + 1.85*(1-build)**2))
    beyond.update(time, cam, aspect)
    const follow = ease(3.5, 5.76, time)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const target = gl.getRenderTarget()
    if (time >= 2.56) {
      reflection.copy(cam)
      const normal = new T.Vector3(0, 1, 0)
      reflection.position.y = -6.48 - cam.position.y
      reflection.up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(normal)
      reflection.lookAt(
        cam
          .getWorldDirection(new T.Vector3())
          .reflect(normal)
          .add(reflection.position),
      )
      reflection.updateMatrixWorld()
      u.mirrorVP.value.multiplyMatrices(
        reflection.projectionMatrix,
        reflection.matrixWorldInverse,
      )
      const width = Math.min(980, Math.round(gl.domElement.width * 0.68))
      mirror.setSize(width, Math.min(1024, Math.round(width / aspect)))
      floor.visible = false
      u.mirrorMap.value = null
      u.mirrored.value = 1
      beyond.mirrored(true)
      gl.setRenderTarget(mirror)
      gl.clear()
      gl.render(scene, reflection)
      gl.setRenderTarget(target)
      floor.visible = true
      u.mirrored.value = 0
      beyond.mirrored(false)
      u.mirrorMap.value = mirror.texture
    }
    if (!entrance.visible) return
    const center = -14 * flight - 13 * follow
    eye.position.set(10, 18, center + 19)
    eye.lookAt(0, 0, center)
    eye.updateMatrixWorld()
    u.lightVP.value.multiplyMatrices(
      eye.projectionMatrix,
      eye.matrixWorldInverse,
    )
    beyond.root.visible = false
    scene.overrideMaterial = depthMaterial
    gl.setRenderTarget(shadow)
    gl.clear()
    gl.render(scene, eye)
    gl.setRenderTarget(target)
    scene.overrideMaterial = null
    beyond.root.visible = time > 3.5
  }
  let retired = false
  function retireEntrance() {
    if (retired) return
    retired = true
    group.remove(entrance)
    const geometries = new Set()
    entrance.traverse(o => { if(o.geometry) geometries.add(o.geometry) })
    geometries.forEach(geometry => geometry.dispose())
    entrance.clear()
    layers.length = curls.length = curtains.length = leaves.length = 0
    u.shadowTex.value = null
    shadow.dispose()
    depthMaterial.dispose()
    dispose()
  }
  return {
    group,
    beyond,
    update,
    dispose() {
      retireEntrance()
      group.traverse((o) => o.geometry?.dispose())
      beyond.dispose()
      mirror.dispose()
      u.grain.value.dispose()
    },
  }
}
