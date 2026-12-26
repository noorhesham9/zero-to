import * as T from 'three'

const V = T.Vector3
const ease = (a, b, t) => T.MathUtils.smootherstep(t, a, b)
const mix = T.MathUtils.lerp

// What lies beyond the last sheet: the settled hero, drawn once by the journey
// into a picture. The camera's last roll and approach are carried by the
// picture and come to rest exactly on the live hero, which replaces it.
export function destination(u) {
  const root = new T.Group()
  const uniforms = {
    picture: { value: null },
    aspect: { value: 1 },
    roll: { value: 0 },
    zoom: { value: 1 },
    turned: { value: 1 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,.999999,1.);}',
    fragmentShader: `uniform sampler2D picture;uniform float aspect,roll,zoom,turned;varying vec2 p;
void main(){
  vec2 q=turned*p*vec2(aspect,1.)/zoom;
  q=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q/vec2(aspect,1.);
  gl_FragColor=vec4(texture2D(picture,q*.5+.5).rgb,1.);
}`,
  })
  const view = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  view.frustumCulled = false
  view.renderOrder = 100
  root.add(view)
  // Continue in the same camera, starting with the intro's last heading.
  function continueCamera(cam, m, { x, go, depth }) {
    const arrive = ease(1.18, 3.1, x)
    const base = cam.position.clone(),
      direction = cam.getWorldDirection(new V())
    cam.position.set(
      mix(base.x, 0, go) + 0.55 * Math.sin(go * Math.PI),
      mix(base.y, mix(3.65, 2.7, m), arrive),
      depth,
    )
    cam.fov = mix(cam.fov, mix(54, 65, m), arrive)
    const final = new V(mix(0, 11.6, m), mix(7.18, 6.25, m), -78)
    direction
      .lerp(final.sub(cam.position).normalize(), ease(0.15, 2.75, x))
      .normalize()
    cam.lookAt(cam.position.clone().add(direction))
    const roll =
      mix(0.076, 0.019, m) * (1 - ease(0, 2.9, x)) -
      0.19 * Math.sin(go * Math.PI)
    cam.rotateZ(roll)
    uniforms.roll.value = roll
    cam.near = mix(0.025, 0.16, go)
  }
  function update(time, cam, aspect) {
    u.outside.value = ease(0.04, 1.54, Math.max(0, time - 3.5))
    uniforms.aspect.value = aspect
    // Just large enough to fill the frame at this roll; 1 when it has levelled.
    const roll = uniforms.roll.value
    uniforms.zoom.value =
      Math.cos(roll) +
      Math.max(aspect, 1 / aspect) * Math.abs(Math.sin(roll))
    root.visible = time > 3.5
    if (root.visible) cam.far = 390
  }
  return {
    root,
    view,
    show(texture) {
      uniforms.picture.value = texture
    },
    /** The floor's mirror camera sees the picture upside down. */
    mirrored(on) {
      uniforms.turned.value = on ? -1 : 1
    },
    continueCamera,
    update,
    dispose() {
      view.geometry.dispose()
      material.dispose()
    },
  }
}
