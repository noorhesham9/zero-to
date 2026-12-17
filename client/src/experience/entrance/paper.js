import * as T from 'three'
import svg from './mark.svg?raw'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import fragmentShader from './paper.frag?raw'
const path = new DOMParser()
  .parseFromString(svg, 'image/svg+xml')
  .querySelector('path')
  .getAttribute('d')
// Each contour becomes an independent architectural cut or insert.
export const contours = new SVGLoader()
  .parse(
    '<svg xmlns="http://www.w3.org/2000/svg"><path d="' + path + '"/></svg>',
  )
  .paths[0].subPaths.map((p) =>
    p
      .getPoints(26)
      .map(
        (v) => new T.Vector2((v.x - 427.42) * 0.006, (559.88 - v.y) * 0.006),
      ),
  )
function map(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(c)
  tex.anisotropy = 4
  return tex
}
function ink(str) {
  return map(2048, 384, (g, w, h) => {
    g.fillStyle = '#fff'
    g.font = '360px Anton'
    const m = g.measureText(str)
    g.scale(
      (w - 14) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
      (h - 14) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
    )
    g.fillText(str, m.actualBoundingBoxLeft + 1, m.actualBoundingBoxAscent + 3)
  })
}
async function fibres(breathe) {
  const w=1024,h=1024
  const c=document.createElement('canvas')
  c.width=w
  c.height=h
  const g=c.getContext('2d')
  {
    let seed = 7121
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const im = g.createImageData(w, h)
    for (let i = 0; i < im.data.length; i += 4) {
      im.data[i] = r() * 255
      im.data[i + 1] = r() * 255
      im.data[i + 2] = 127
      im.data[i + 3] = 255
    }
    g.putImageData(im, 0, 0)
    await breathe()
    for (let i = 0; i < 65000; i++) {
      if(i%4000===0)await breathe()
      let x = r() * w,
        y = r() * h,
        a = r() * 6.28,
        l = r() * 11 + 2
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(
        x + Math.cos(a) * l * 0.5 + 2,
        y + Math.sin(a) * l * 0.5,
        x + Math.cos(a) * l,
        y + Math.sin(a) * l,
      )
      g.lineWidth = 0.4 + r()
      g.strokeStyle = r() > 0.5 ? 'rgba(255,245,255,.32)' : 'rgba(30,0,0,.3)'
      g.stroke()
    }
  }
  const t=new T.CanvasTexture(c)
  t.anisotropy=4
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
export async function studio(pano,breathe) {
  const u = {
    shadowTex: { value: null },
    pano: { value: pano },
    mirrorMap: { value: null },
    mirrorVP: { value: new T.Matrix4() },
    mirrored: { value: 0 },
    age: { value: 0 },
    pulse: { value: 0 },
    outside: { value: 0 },
    lightVP: { value: new T.Matrix4() },
    grain: { value: await fibres(breathe) },
    title: { value: ink('FROM ZERO.') },
    tag: { value: ink('TO EVERYTHING.') },
    clock: { value: 0 },
    sun: { value: 0 },
    portrait: { value: 0 },
  }
  const vertexShader = `
 varying vec3 P,N,L; varying vec2 U;
 void main(){
    L=position;U=uv;P=(modelMatrix*vec4(position,1.)).xyz;
    N=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
  const mats = new Map()
  function material(color, role = 0, depth = 0) {
    const id = color + '-' + role + '-' + depth
    if (mats.has(id)) return mats.get(id)
    const m = new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader,
      fragmentShader,
      uniforms: {
        ...u,
        base: { value: new T.Vector3(...color) },
        role: { value: role },
        depth: { value: depth },
      },
    })
    mats.set(id, m)
    return m
  }
  return {
    u,
    material,
    dispose() {
      for (const m of mats.values()) m.dispose()
      mats.clear()
      for (const slot of [u.tag,u.title]) {
        slot.value?.dispose()
        slot.value = null
      }
    },
  }
}
