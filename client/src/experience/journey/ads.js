import * as T from "three";
import { mix, PI } from "./core";

// The four billboards that open. Each one is its approved Blender scene with
// the light kept in layers: what the night street throws on it, and its own
// lamps. Positions are metres in the board's own frame: x right, y into the
// board, z up from its lower edge.
const LIGHT = `uniform sampler2D mapOn,mapBase;uniform float rOn,rBase,on;varying vec2 v;`;
const lightOf = `vec3 lit4(vec2 u){vec3 a=texture2D(mapOn,u).rgb,b=texture2D(mapBase,u).rgb;return a*a*rOn*on+b*b*rBase*night*(1.+2.2*(1.-on));}`;
const project = `vec4 w=local*vec4(q,1.);M=w.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);`;
export const uvVertex = `varying vec2 v;void main(){v=uv;vec3 q=position;${project}}`;

const turnZ = (x, y, a) =>
  new T.Matrix4().makeTranslation(x, y, 0).multiply(new T.Matrix4().makeRotationZ(a)).multiply(new T.Matrix4().makeTranslation(-x, -y, 0));
const turnX = (y, z, a) =>
  new T.Matrix4().makeTranslation(0, y, z).multiply(new T.Matrix4().makeRotationX(a)).multiply(new T.Matrix4().makeTranslation(0, -y, -z));

export function ads({ add, material, tex, info, frames }) {
  const boards = frames.map((at, i) => ({ at, i, on: { value: 0 }, dress: [], parts: {} }));

  // One baked part: its place in the atlas, its two light maps.
  function part(i, name, key, { move, extra = {}, order = 0, extras } = {}) {
    const from = tex.models["ad" + i][name],
      b = boards[i];
    const file = `a${i}-${key || name}`;
    const m = material(
      uvVertex,
      LIGHT + lightOf + `void main(){put(lit4(v),1.);}`,
      { mapOn: tex.maps[file + "-on"], mapBase: tex.maps[file + "-base"], rOn: tex.light[file + "-on"], rBase: tex.light[file + "-base"], ...extra },
      extras,
    );
    m.uniforms.on = b.on;
    from.updateMatrix();
    const o = add(from.geometry, m, order, at(i, from.matrix, move));
    o.userData.own = from.matrix.clone();
    b.parts[name] = o;
    return o;
  }
  const at = (i, own, move) => {
    const m = frames[i].clone();
    if (move) m.multiply(move);
    return m.multiply(own);
  };
  function shift(o, i, move) {
    o.matrix.copy(at(i, o.userData.own, move));
    o.material.uniforms.local.value.copy(o.matrix);
    o.matrixWorldNeedsUpdate = true;
  }
  // Tubes, strips and small lamps that shine by themselves.
  function shining(i, name = "emit", level = boards[i].on) {
    const from = tex.models["ad" + i][name];
    if (!from) return;
    from.updateMatrix();
    const m = material(
      `attribute vec4 _tone;varying vec4 A;void main(){A=_tone;vec3 q=position;${project}}`,
      `uniform float range,on;varying vec4 A;void main(){vec3 c=baked(A)*range;put(c*on+c*.0025*night,1.);}`,
      { range: from.userData.range },
    );
    m.uniforms.on = level;
    return add(from.geometry, m, 0, at(i, from.matrix));
  }
  // A flat picture in the board's frame: a logo, the view of the farm.
  function picture(i, map, { x0, x1, y, z0, z1 }, { gain = 1, alpha = false, order = 0, level = boards[i].on } = {}) {
    const g = new T.PlaneGeometry(1, 1),
      m = material(
        uvVertex,
        `uniform sampler2D map;uniform float gain,on;varying vec2 v;void main(){vec4 t=texture2D(map,vec2(v.x,1.-v.y));vec3 c=pow(t.rgb,vec3(2.2));put(c*(gain*on+.012*night),${alpha ? "t.a" : "1."});}`,
        { map, gain },
        alpha ? { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 } : {},
      );
    m.uniforms.on = level;
    const own = new T.Matrix4()
      .makeTranslation((x0 + x1) / 2, y, (z0 + z1) / 2)
      .multiply(new T.Matrix4().makeRotationX(PI / 2))
      .multiply(new T.Matrix4().makeScale(x1 - x0, z1 - z0, 1));
    const o = add(g, m, order, at(i, own));
    o.userData.own = own;
    return o;
  }

  // The posts each board stands on. They were made for boards about 7.5 m up;
  // on tall screens the boards hang higher, the two highest on a single post.
  const LEG = 2.75;
  function post(i, side, model = side < 0 ? "legl" : "legr") {
    const z = info.big[i][2],
      own = [7.4, 7.6, 7.6, 7.6][i],
      x = info.posts?.[i] || [-LEG, LEG];
    if (x.length === 1 && side < 0 && model !== "ivy") return null;
    const to = x.length === 1 ? x[0] : side * LEG;
    const from = model === "ivy" ? -LEG : side * LEG;
    return new T.Matrix4().makeTranslation(to - from, 0, 0).scale(new T.Vector3(1, 1, info.posts ? z / own : 1));
  }
  boards.forEach((b, i) => {
    for (const side of [-1, 1]) {
      const name = side < 0 ? "legl" : "legr",
        move = tex.models["ad" + i][name] && post(i, side);
      if (move) part(i, name, "shell", { move });
    }
  });

  // ---- 1. Believers Gym: a heavy wall and a red door ----
  part(0, "shell");
  const door = part(0, "door");
  shining(0);
  picture(0, tex.maps["logo-gym"], { x0: -5.12, x1: -3.57, y: -0.03, z0: 5.96, z1: 6.457 }, { alpha: true, gain: 1, order: 5 });

  // The red light behind the door that stands ajar. From the street it is all
  // one sees of the gym; it thins out as the door opens. The wet road sees it
  // much stronger, which is what makes the long red streak.
  const ember = picture(0, tex.maps["logo-gym"], { x0: 3.06, x1: 4.74, y: -0.035, z0: 0.31, z1: 4.54 }, { alpha: true, order: 6 });
  ember.material.fragmentShader = ember.material.fragmentShader.replace(
    /void main\(\)\{.*\}$/s,
    `uniform float leak;void main(){vec2 e=smoothstep(vec2(0.),vec2(.10,.05),v)*smoothstep(vec2(0.),vec2(.10,.05),1.-v);
put(vec3(1.,.045,.03)*on*leak*(.45+.55*smoothstep(0.,.7,v.x)),clamp(e.x*e.y,0.,1.)*min(1.,leak));}`,
  );
  ember.material.uniforms.leak = { value: 1 };

  // Seen only by the wet road: the same light, drawn down to the pavement.
  const streak = picture(0, tex.maps["logo-gym"], { x0: 0.6, x1: 5.6, y: -0.6, z0: -7, z1: 4.6 }, { alpha: true, order: 6 });
  streak.material.depthTest = false;
  streak.material.fragmentShader = streak.material.fragmentShader.replace(
    /void main\(\)\{.*\}$/s,
    `uniform float leak;void main(){float s=sin(3.1416*v.x);put(vec3(1.,.035,.02)*on*leak,s*s*smoothstep(0.,.25,v.y)*smoothstep(0.,.2,1.-v.y));}`,
  );
  streak.material.uniforms.leak = { value: 0 };

  // ---- 2. Al Hashimia Farms: a window on the day ----
  part(1, "shell");
  boards[1].parts.emit = shining(1);
  const farm = picture(1, tex.maps["farm-view"], { x0: -5.5, x1: 5.5, y: 0.1, z0: 0, z1: 6.6 }, { gain: 1.05 });
  picture(1, tex.maps["logo-farm"], { x0: -5.08, x1: -3.33, y: 0.02, z0: 5.476, z1: 6.3 }, { alpha: true, gain: 0.95, order: 5 });
  const grass = ["grass", "ivy"]
    .filter((n) => tex.models.ad1[n])
    .map((name) => {
      const blades = tex.models.ad1[name];
      blades.updateMatrix();
      const m = material(
        `attribute vec4 _tone;uniform mat4 hang;uniform float clock;varying vec4 A;void main(){A=_tone;vec3 q=position;vec4 w=local*vec4(q,1.);
float s=_tone.a*_tone.a;float g=sin(clock*1.3+w.x*1.1+w.y*.7)+.5*sin(clock*2.7+w.x*2.3);w.x+=s*.045*g;M=w.xyz;
gl_Position=projectionMatrix*viewMatrix*hang*w;}`,
        `uniform float range,base,on;varying vec4 A;void main(){vec3 c=baked(A)*range;put(c*on+c*base*night,1.);}`,
      { range: blades.userData.range, base: blades.userData.base, hang: new T.Matrix4() },
      );
      m.uniforms.on = boards[1].on;
      boards[1].parts[name] = add(blades.geometry, m, 0, at(1, blades.matrix, name === "ivy" ? post(1, -1, "ivy") : undefined));
      return m;
    });

  // ---- 3. Solarium: the street lamps look at one bag ----
  const lamps = { value: 0 },
    alone = { value: 0 }, // 0: all lamps, 1: only the one on the bag
    hush = { value: 0 }; // the logo steps back with the other lamps
  const LAMPLIT =
    LIGHT +
    `uniform sampler2D mapLamps;uniform float rLamps,lamps,alone;uniform vec3 star;` +
    lightOf +
    `float pool(){return lamps*mix(1.,mix(.035,1.,smoothstep(3.5,1.9,length(M-star))),alone);}`;
  const star = new T.Vector3(3, -1, 1.55).applyMatrix4(frames[2]);
  const bagLight = (key) => ({
    mapOn: tex.maps[`a2-${key}-on`],
    mapBase: tex.maps[`a2-${key}-base`],
    mapLamps: tex.maps[`a2-${key}-lamps`],
    rOn: tex.light[`a2-${key}-on`],
    rBase: tex.light[`a2-${key}-base`],
    rLamps: tex.light[`a2-${key}-lamps`],
  });
  const showcase = {};
  for (const [name, key] of Object.entries({ shell: "shell", trim: "trim", trimlid: "trim", bag: "bag", baglid: "bag" })) {
    const from = tex.models.ad2[name];
    from.updateMatrix();
    const m = material(
      uvVertex,
      LAMPLIT + `void main(){vec3 l=texture2D(mapLamps,v).rgb;put(lit4(v)*mix(1.,.14,alone)+l*l*rLamps*pool(),1.);}`,
      { ...bagLight(key), star },
    );
    m.uniforms.on = boards[2].on;
    m.uniforms.lamps = lamps;
    m.uniforms.alone = alone;
    const o = add(from.geometry, m, 0, at(2, from.matrix));
    o.userData.own = from.matrix.clone();
    showcase[name] = o;
  }
  shining(2);
  picture(2, tex.maps["logo-solarium"], tex.places.solarium, { alpha: true, gain: 0.9, order: 5, level: hush });
  // satin under the lid
  const HINGE = { y: -0.31, z: 2.635 };
  const lining = add(
    new T.PlaneGeometry(1, 1),
    material(
      uvVertex,
      `uniform float on;varying vec2 v;void main(){vec2 p=abs(v*2.-1.);if(pow(p.x,9.)+pow(p.y,9.)>1.)discard;
 vec2 g=v*vec2(12.,5.);float a=abs(sin((g.x+g.y)*3.14159)),b=abs(sin((g.x-g.y)*3.14159));float puff=pow(a*b,.35);
 put(vec3(.34,.030,.055)*(.25+.95*puff)*(.12+on),1.);}`,
      {},
    ),
    0,
    at(2, new T.Matrix4()),
  );
  lining.userData.own = new T.Matrix4().makeTranslation(3, -1, 2.62).multiply(new T.Matrix4().makeScale(3.6, 1.32, 1));
  lining.material.uniforms.on = boards[2].on;

  // lamp heads that glow and the beams they throw, one level for each lamp
  const heads = (info.heads || []).filter((h) => h.gate);
  const cone = new T.CylinderGeometry(1, 1, 1, 28, 1, true);
  const beams = heads.map((h) => {
    const a = new T.Vector3(...h.at),
      d = new T.Vector3(...h.aim).normalize();
    const geo = cone.clone(),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = 0.5 - p.getY(i),
        r = mix(h.r, h.r1, t);
      p.setXYZ(i, p.getX(i) * r, p.getZ(i) * r, t * h.L);
    }
    geo.computeVertexNormals();
    const own = new T.Matrix4().compose(a, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d), new T.Vector3(1, 1, 1));
    const o = add(
      geo,
      material(
        `varying vec2 v;varying vec3 W;uniform vec3 axis,from;void main(){v=uv;vec3 q=position;${project}}`,
        `uniform float level,len;uniform vec3 axis,from,eye;varying vec2 v;void main(){
 vec3 d=M-from;float t=clamp(dot(d,axis)/len,0.,1.);vec3 n=normalize(d-axis*dot(d,axis)),e=normalize(eye-M);
 e=normalize(e-axis*dot(e,axis));float f=pow(abs(dot(n,e)),1.6);
 float g=f*pow(1.-t,1.35)*.20*level;vec3 c=vec3(1.,.80,.56)*g;gl_FragColor=vec4(c*(raw>.5?.35:1.),raw>.5?0.:1.);}`,
        { level: 0, len: h.L, axis: d, from: a, eye: new T.Vector3() },
        { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
      ),
      6,
      own,
    );
    const lens = add(
      new T.CircleGeometry(h.r * 0.86, 28),
      material(uvVertex, `uniform float level;varying vec2 v;void main(){float d=length(v-.5)*2.;put(vec3(1.,.80,.55)*(9.*exp(-d*d*2.)+1.2)*level+vec3(.01)*night,1.);}`, { level: 0 }),
      0,
      own.clone().multiply(new T.Matrix4().makeTranslation(0, 0, 0.02)),
    );
    return { o, lens };
  });

  // ---- 4. Interior: raw brick on one side, the finished room on the other ----
  part(3, "shell");
  part(3, "fin");
  const raw = part(3, "raw");
  const clutter = part(3, "clutter", "raw");
  shining(3);
  picture(3, tex.maps["logo-interior"], tex.places.interior, { alpha: true, gain: 1, order: 5 });

  // ---- The seven small boards ----
  const posters = info.small.map(([x, y, z, yaw], i) => {
    const m = material(
      uvVertex,
      `uniform sampler2D map;uniform float gain,on;varying vec2 v;void main(){vec3 c=pow(texture2D(map,vec2(v.x,1.-v.y)).rgb,vec3(2.2));put(c*(gain*on+.03*night)+vec3(.002,.0024,.004)*night,1.);}`,
      { map: tex.maps["poster-" + i], gain: info.glow?.[i] ?? 0.5, on: 0 },
    );
    const own = info.stand(x, y, z, yaw)
      .multiply(new T.Matrix4().makeTranslation(0, -0.032, 1.65))
      .multiply(new T.Matrix4().makeRotationX(PI / 2))
      .multiply(new T.Matrix4().makeScale(2, 3.1, 1));
    add(new T.PlaneGeometry(1, 1), m, 0, own);
    return { y, on: m.uniforms.on };
  });

  let embers = 1;
  const state = { door: 0, lid: 0, dim: heads.map(() => 1) };
  return {
    boards,
    posters,
    farm,
    raw,
    // door 0..1, lid 0..1, dim: what is left of each lamp
    pose({ door: d = 0, lid = 0, dim }) {
      if (state.door !== d) shift(door, 0, turnZ(3.05, -0.02, -1.32 * (state.door = d)));
      embers = 1 - Math.min(1, d / 0.6);
      if (state.lid !== lid || !state.set) {
        state.lid = lid;
        state.set = true;
        const m = turnX(HINGE.y, HINGE.z, -1.95 * lid);
        for (const n of ["trimlid", "baglid"]) shift(showcase[n], 2, m);
        shift(lining, 2, m);
        lining.visible = lid > 0.01;
      }
      const lit = boards[2].on.value;
      let sum = 0;
      beams.forEach(({ o, lens }, i) => {
        const v = lit * (dim ? dim[i] : 1);
        sum += v;
        o.material.uniforms.level.value = lens.material.uniforms.level.value = v;
        o.visible = v > 0.003;
      });
      const n = beams.length;
      const left = n && lit > 1e-4 ? sum / (n * lit) : 1;
      alone.value = n > 1 ? Math.min(1, ((1 - left) * n) / (n - 1)) : 0;
      lamps.value = n ? lit : 0;
      hush.value = lit * (1 - 0.88 * alone.value);
    },
    clear(on) {
      clutter.visible = on;
    },
    draw(eye, hang, mirrored) {
      ember.material.uniforms.leak.value = 0.85 * embers;
      ember.visible = !mirrored && boards[0].on.value > 0.01 && embers > 0.01;
      streak.material.uniforms.leak.value = 7;
      streak.visible = !!mirrored && boards[0].on.value > 0.01;
      for (const m of grass) m.uniforms.hang.value.copy(hang);
      for (const { o } of beams) o.material.uniforms.eye.value.copy(eye);
    },
    lampCount: heads.length,
  };
}
