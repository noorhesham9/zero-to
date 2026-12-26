import * as T from "three";
import { smooth, PI, sin } from "./core";
import { uvVertex } from "./ads";

// What is behind the billboards. A world is only ever drawn through its own
// opening (a door, a window, the mouth of a bag) until the camera has gone
// through, so the street and the world share one picture without a cut.
const project = `vec4 w=local*vec4(q,1.);M=w.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);`;

// Laid over what is behind it, but drawn among the solid things.
const OVER = { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, depthWrite: false };

export function worlds({ add, material, tex, frames, small }) {
  const inner = new T.Group();
  const own = { shades: [], list: [] };

  function world(i) {
    const group = new T.Group(),
      ref = i + 1;
    group.visible = false;
    inner.add(group);
    const gate = { stencilWrite: true, stencilRef: ref, stencilFunc: T.EqualStencilFunc };
    const mats = [];
    function put(geometry, vertex, fragment, uniforms, { order = 3, matrix, extras = {}, instanced } = {}) {
      const m = material(vertex, fragment, uniforms, { ...gate, ...extras });
      mats.push(m);
      const o = add(geometry, m, order, matrix ? frames[i].clone().multiply(matrix) : frames[i], group);
      if (instanced) o.frustumCulled = false;
      return o;
    }
    const w = {
      i,
      group,
      put,
      inside: false,
      // once through the opening there is nothing left to look through
      enter(yes) {
        if (w.inside === yes) return;
        w.inside = yes;
        for (const m of mats) m.stencilFunc = yes ? T.AlwaysStencilFunc : T.EqualStencilFunc;
        if (w.portal) for (const o of [w.portal, w.hole, w.seal, ...(w.more || [])]) o.visible = !yes;
      },
    };
    own.list[i] = w;
    return w;
  }
  // The opening: first its shape goes to the stencil, wherever nothing on the
  // street is in front of it, then the depth behind it is cleared.
  function opening(w, geometry, matrix, shape = "", uniforms = {}) {
    const ref = w.i + 1,
      m = frames[w.i].clone().multiply(matrix);
    w.portal = add(
      geometry,
      material(
        uvVertex,
        `varying vec2 v;${uniforms.reach ? "uniform float reach;" : ""}void main(){${shape}gl_FragColor=vec4(0.);}`,
        Object.fromEntries(Object.entries(uniforms).map(([k]) => [k, 0])),
        { colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: ref, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp },
      ),
      2,
      m,
      w.group,
    );
    for (const [k, u] of Object.entries(uniforms)) w.portal.material.uniforms[k] = u;
    w.hole = add(
      geometry,
      material(
        `varying vec2 v;void main(){v=uv;vec3 q=position;${project}gl_Position.z=gl_Position.w*.9999999;}`,
        `void main(){gl_FragColor=vec4(0.,0.,0.,1.);}`,
        {},
        { depthFunc: T.AlwaysDepth, stencilWrite: true, stencilRef: ref, stencilFunc: T.EqualStencilFunc },
      ),
      2.1,
      m,
      w.group,
    );
    // Last, the opening gets its own depth back, so that street lights far
    // behind it do not shine over the world.
    w.seal = add(
      geometry,
      material(uvVertex, `void main(){gl_FragColor=vec4(0.);}`, {}, { colorWrite: false, depthFunc: T.AlwaysDepth, stencilWrite: true, stencilRef: ref, stencilFunc: T.EqualStencilFunc }),
      3.9,
      m,
      w.group,
    );
  }
  const standing = (x0, x1, y, z0, z1) =>
    new T.Matrix4()
      .makeTranslation((x0 + x1) / 2, y, (z0 + z1) / 2)
      .multiply(new T.Matrix4().makeRotationX(PI / 2))
      .multiply(new T.Matrix4().makeScale(x1 - x0, z1 - z0, 1));
  const plane = () => new T.PlaneGeometry(1, 1);
  const LIT = `uniform sampler2D map;uniform float range,level;varying vec2 v;vec3 lit1(vec2 u){vec3 a=texture2D(map,u).rgb;return a*a*range;}`;
  const model = (i, name) => {
    const o = tex.models["world" + i][name];
    o.updateMatrix();
    return o;
  };
  const EYE = `uniform vec3 seer;`;
  const seer = { value: new T.Vector3() };

  // ---- 1. The gym: dark, and red light that runs ahead of you ----
  const gym = world(0),
    run = { value: 0 };
  {
    const haze = `vec3 mist(vec3 c,float k){float d=length(seer-M);float f=1.-exp(-d*.030);return mix(c,vec3(.050,.0035,.0025)*k,f*f*.9);}`;
    const room = model(0, "room"),
      emit = model(0, "emit");
    const a = gym.put(
      room.geometry,
      `varying float Y;varying vec2 v;void main(){v=uv;vec3 q=position;Y=(OWN*vec4(q,1.)).y;${project}}`.replace("varying float Y;", "uniform mat4 OWN;varying float Y;"),
      LIT + EYE + haze + `uniform float rush;varying float Y;void main(){float k=mix(.10,1.,smoothstep(Y-3.,Y+3.,rush));put(mist(lit1(v)*k,k),1.);}`,
      { map: tex.maps["w0-room-on"], range: tex.light["w0-room-on"], OWN: room.matrix.clone() },
      { matrix: room.matrix },
    );
    const b = gym.put(
      emit.geometry,
      `attribute vec4 _tone;uniform mat4 OWN;varying float Y;varying vec4 A;void main(){A=_tone;vec3 q=position;Y=(OWN*vec4(q,1.)).y;${project}}`,
      EYE + haze + `uniform float range,rush;varying float Y;varying vec4 A;void main(){float u=smoothstep(Y-1.6,Y+.2,rush);float k=u<.35?u*1.6:u<.5?.12:mix(.12,1.,smoothstep(.5,.8,u));put(mist(baked(A)*range*(.02+k),k),1.);}`,
      { range: emit.userData.range, OWN: emit.matrix.clone() },
      { matrix: emit.matrix },
    );
    for (const o of [a, b]) Object.assign(o.material.uniforms, { rush: run, seer });
    const logo = gym.put(
      plane(),
      uvVertex,
      `uniform sampler2D map;uniform float rush;varying vec2 v;void main(){vec4 t=texture2D(map,vec2(v.x,1.-v.y));put(pow(t.rgb,vec3(2.2))*1.7*smoothstep(15.,18.5,rush),t.a);}`,
      { map: tex.maps["logo-gym"] },
      { matrix: standing(0.8, 7.0, 18.9, 3.35, 3.35 + (6.2 * 468) / 1460), order: 3.2, extras: OVER },
    );
    logo.material.uniforms.rush = run;
    // dust hanging in the red light
    const n = small ? 160 : 420,
      g = new T.BufferGeometry(),
      p = new Float32Array(n * 3),
      s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      p[i * 3] = -2.4 + 12.6 * ((i * 0.7548777) % 1);
      p[i * 3 + 1] = 0.8 + 17 * ((i * 0.5698403) % 1);
      p[i * 3 + 2] = 0.2 + 5 * ((i * 0.3819660 + 0.13) % 1);
      s[i] = (i * 0.618034) % 1;
    }
    g.setAttribute("position", new T.BufferAttribute(p, 3));
    g.setAttribute("seed", new T.BufferAttribute(s, 1));
    const pts = new T.Points(
      g,
      material(
        `attribute float seed;uniform float clock,px;varying float L;void main(){vec3 q=position;q.x+=.25*sin(clock*.21+seed*40.);q.z+=.22*sin(clock*.17+seed*77.);${project}L=.35+.65*sin(clock*.6+seed*90.)*sin(clock*.6+seed*90.);gl_PointSize=clamp(px*.012/gl_Position.w,1.,7.);}`,
        `uniform float rush;varying float L;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.10,.06)*L*.34*max(0.,1.-d)*smoothstep(1.,6.,rush),1.);}`,
        { px: 900 },
        { ...{ stencilWrite: true, stencilRef: 1, stencilFunc: T.EqualStencilFunc }, depthWrite: false, blending: T.AdditiveBlending },
      ),
    );
    pts.material.uniforms.rush = run;
    pts.material.uniforms.local.value.copy(frames[0]);
    pts.matrixAutoUpdate = false;
    pts.matrix.copy(frames[0]);
    pts.frustumCulled = false;
    pts.renderOrder = 3.5;
    gym.group.add(pts);
    gym.dust = pts;
    opening(gym, plane(), standing(3.05, 4.75, 0.3, 0.0, 4.55));
  }

  // ---- 2. The farm: a slope of grass that falls away behind the fence ----
  const farm = world(1),
    day = { value: 0 },
    // Where the eye is when the picture on the board gives way to the real
    // distance, and how much further off that is; later it opens out a little.
    FAR = [
      { eye: new T.Vector3(-0.4, -15, 2.9), k: 3.007 },
      { eye: new T.Vector3(0, -10, 2.7), k: 4 },
    ];
  {
    // just under the line of sight over the board's own grass, so that the
    // land meets the foot of the far picture
    const under = (y) => 0.35 - 0.235 * y - 0.3 - 0.2 * smooth(0, 3, y);
    const roll = (x, y) => under(y) + 0.0035 * x * x * smooth(4, 20, y) + 0.13 * sin(x * 0.55 + 1) * sin(y * 0.42) * smooth(1, 5, y) * (1 - smooth(18, 28, y));
    // Sky, sun and the line where they meet the land.
    const heaven = `vec3 dome(vec3 d){float up=d.z;vec3 c=mix(vec3(.62,.80,.95),vec3(.115,.30,.62),smoothstep(-.02,.62,up));
 vec3 s=normalize(vec3(-.52,.70,.36));float g=max(0.,dot(d,s));c+=vec3(1.,.80,.50)*(.42*pow(g,9.)+1.1*pow(g,90.)+9.*smoothstep(.9992,.9997,g));return c;}`;
    const sky = farm.put(
      new T.SphereGeometry(1, 32, 20),
      `varying vec3 D;uniform vec3 seer;uniform mat3 back;void main(){D=back*position;vec3 q=seer+position*300.;M=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);gl_Position.z=gl_Position.w*.999999;}`,
      heaven + `varying vec3 D;void main(){put(dome(normalize(D))*1.02,1.);}`,
      { back: new T.Matrix3().setFromMatrix4(frames[1].clone().invert()) },
      { order: 2.5, extras: { depthWrite: false } },
    );
    sky.matrix.identity();
    sky.material.uniforms.seer = seer;
    // The approved picture, hung far away so that it has real distance.
    const pane = FAR.map(({ eye, k }) => {
      const at = (v, a) => a + (v - a) * k;
      return [at(-16.5, eye.x), at(16.5, eye.x), at(0.1, eye.y), at(0, eye.z), at(6.6, eye.z)];
    });
    const view = farm.put(
      plane(),
      uvVertex,
      heaven +
        `uniform sampler2D map;varying vec2 v;void main(){float x=abs(v.x*3.-1.);x=x>1.?2.-x:x;
 vec3 c=pow(texture2D(map,vec2(clamp(x,.001,.999),1.-v.y)).rgb,vec3(2.2))*1.05;put(c,smoothstep(0.,.16,1.-v.y));}`,
      { map: tex.maps["farm-view"] },
      { matrix: standing(...pane[0]), order: 2.6, extras: OVER },
    );
    farm.look = (k) => {
      view.matrix.copy(frames[1]).multiply(standing(...pane[0].map((v, i) => v + (pane[1][i] - v) * k)));
      view.material.uniforms.local.value.copy(view.matrix);
      view.matrixWorldNeedsUpdate = true;
    };
    // the meadow
    const nx = 60,
      ny = 70,
      g = new T.PlaneGeometry(1, 1, nx, ny),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5,
        v = p.getY(i) + 0.5,
        y = 0.12 + 33 * v * v,
        x = (u - 0.5) * (16 + y * 4.2);
      p.setXYZ(i, x, y, roll(x, y));
    }
    const green = `float shade(vec2 p){return smoothstep(.36,.62,noise(p*vec2(.30,.42)+11.)*.75+noise(p*1.3)*.25);}
vec3 turf(vec2 p){float a=noise(p*.55),b=noise(p*2.3+7.),c=noise(p*13.),d=noise(p*37.);vec3 g=mix(vec3(.030,.085,.008),vec3(.115,.190,.020),a*.6+b*.4);g=mix(g,vec3(.21,.20,.050),smoothstep(.60,.9,noise(p*.23+3.))*.55);return g*(.35+.7*c+.45*d);}
vec3 sunny(vec3 c,vec2 p){return c*mix(vec3(.30,.40,.42),vec3(1.12,1.,.74),shade(p));}`;
    farm.put(
      g,
      `varying vec3 L;void main(){vec3 q=position;L=q;${project}}`,
      green + `varying vec3 L;void main(){vec3 c=turf(L.xy)*1.7;c=mix(c,vec3(.10,.19,.045),smoothstep(12.,30.,L.y)*.5);put(sunny(c,L.xy),1.);}`,
      {},
      { matrix: new T.Matrix4() },
    );
    // The bank the board stands on, seen beside and below it while the day
    // comes out into the street.
    const foot = (x, y) => 0.05 + (-3.1 + 0.05 * y + 0.22 * sin(x * 0.7) + 0.12 * sin(x * 1.9 + y) - 0.05) * (1 - smooth(-0.6, 0.12, y));
    const bank = new T.PlaneGeometry(1, 1, 70, 40),
      b = bank.attributes.position;
    for (let i = 0; i < b.count; i++) {
      const x = b.getX(i) * 90,
        t = b.getY(i) + 0.5,
        y = 0.13 - 14 * t * t;
      b.setXYZ(i, x, y, foot(x, y));
    }
    farm.put(
      bank,
      `varying vec3 L;void main(){vec3 q=position;L=q;${project}}`,
      green + `varying vec3 L;void main(){vec2 p=vec2(L.x,L.y+L.z);put(sunny(turf(p)*1.7,p),1.);}`,
      {},
      { matrix: new T.Matrix4() },
    );
    // blades, thicker near the way in
    const count = small ? 14000 : 62000,
      blade = new T.InstancedBufferGeometry();
    blade.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.75, 0, 0.45, 0.75, 0, 0.45, 0, 0, 1], 3));
    blade.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]);
    const root = new Float32Array(count * 4),
      lean = new Float32Array(count * 4);
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < count; i++) {
      // one third on the way in, the rest around the place where we stop
      const y = i % 3 ? 6.6 + 16 * Math.pow(rnd(), 1.9) - 4.6 * rnd() * rnd() : 0.15 + 7 * rnd(),
        x = i % 3 ? (rnd() - 0.5) * (6 + Math.max(0, y - 6) * 2.5) : (rnd() - 0.5) * (12 + y * 1.5);
      if (i % 7 === 6) {
        const fx = (rnd() - 0.5) * 34,
          fy = 0.1 - 4.5 * Math.pow(rnd(), 1.6);
        root.set([fx, fy, foot(fx, fy) - 0.03, 0.3 + 0.35 * rnd()], i * 4);
      } else root.set([x, y, roll(x, y) - 0.02, 0.16 + 0.2 * rnd() + 0.26 * smooth(0.5, 1, Math.abs(sin(x * 0.7) * sin(y * 0.6)))], i * 4);
      lean.set([(rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.9, rnd() * PI, rnd()], i * 4);
    }
    blade.setAttribute("root", new T.InstancedBufferAttribute(root, 4));
    blade.setAttribute("lean", new T.InstancedBufferAttribute(lean, 4));
    blade.instanceCount = count;
    farm.put(
      blade,
      `attribute vec4 root,lean;uniform float clock;varying vec3 L;varying float T1,R;
void main(){float t=position.z;T1=t;R=lean.w;float w0=(.009+.006*lean.w)*(1.+.09*max(0.,root.y-7.));vec2 side=vec2(cos(lean.z),sin(lean.z));
float gust=sin(clock*1.5+root.x*.8+root.y*.5)+.6*sin(clock*2.9+root.x*1.9);vec3 q=root.xyz+vec3(side*position.x*w0,t*root.w);q.xy+=(lean.xy*root.w+vec2(.05,.02)*gust)*t*t;L=vec3(root.xy,t);${project}}`,
      green + `varying vec3 L;varying float T1,R;void main(){vec3 c=mix(turf(L.xy)*.35,mix(vec3(.10,.24,.016),vec3(.30,.38,.050),R)*1.25,T1*T1*.9+.1);c*=mix(.75,1.25,R);put(sunny(c,L.xy),1.);}`,
      {},
      { matrix: new T.Matrix4(), instanced: true },
    );
    // daisies
    const dn = small ? 220 : 700,
      dg = new T.InstancedBufferGeometry(),
      base = new T.CircleGeometry(1, 10);
    dg.index = base.index;
    dg.setAttribute("position", base.attributes.position);
    dg.setAttribute("uv", base.attributes.uv);
    const dp = new Float32Array(dn * 4);
    for (let i = 0; i < dn; i++) {
      const y = 0.8 + 15 * rnd(),
        x = (rnd() - 0.5) * (11 + y),
        c = Math.floor(rnd() * 9);
      dp.set([x + sin(c) * 0.4, y, roll(x, y) + 0.24 + 0.2 * rnd(), rnd()], i * 4);
    }
    dg.setAttribute("root", new T.InstancedBufferAttribute(dp, 4));
    dg.instanceCount = dn;
    farm.put(
      dg,
      `attribute vec4 root;uniform float clock;varying vec2 v;varying float R;void main(){v=uv;R=root.w;float r=.026+.02*fract(root.w*7.);vec3 q=root.xyz+vec3(position.x*r,-position.y*r*.55,position.y*r*.8);q.x+=.03*sin(clock*1.5+root.x*.8+root.y*.5);${project}}`,
      `varying vec2 v;varying float R;void main(){vec2 d=v-.5;float r=length(d)*2.,a=atan(d.y,d.x);if(r>.62+.38*abs(cos(a*5.)))discard;vec3 c=r<.3?vec3(1.,.62,.05):R>.55?vec3(1.05,1.02,.92):vec3(1.05,.80,.12);put(c*(.8+.3*r)*.92,1.);}`,
      {},
      { matrix: new T.Matrix4(), instanced: true },
    );
    // palms, bushes and trees that carry the picture's land out to both sides
    const plants = {
      palm0: [[-18.6, 17, 1.0, 0.4], [-27, 27, 1.4, 2], [21.5, 21, 1.1, 1.1], [31, 28, 1.6, 0.2], [-36, 26, 1.7, 1]],
      palm1: [[-22.5, 21, 1.15, 1.7], [17.8, 15.5, 0.95, 4], [27, 24, 1.4, 2.2], [38, 27, 1.6, 0.7]],
      bush0: [],
      bush1: [],
      tree0: [[25.5, 26.5, 2.9, 1], [23.4, 29, 2.5, 4], [29, 25, 2.9, 3], [34, 27, 3.6, 5], [-31, 25, 3.0, 0], [-38, 27, 3.6, 2], [42, 25, 3.6, 4]],
    };
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1,
        t = Math.floor(i / 2) / 12;
      plants[i % 3 ? "bush0" : "bush1"].push([side * (12.4 + 1.4 * rnd() + 11 * t), 9 + 17 * t + rnd(), 1 + 0.7 * rnd() + t, rnd() * 6]);
    }
    for (const [name, spots] of Object.entries(plants)) {
      const from = model(1, name),
        ig = new T.InstancedBufferGeometry();
      ig.index = from.geometry.index;
      for (const [k, a] of Object.entries(from.geometry.attributes)) ig.setAttribute(k, a);
      const a = new Float32Array(spots.length * 4),
        b = new Float32Array(spots.length);
      spots.forEach(([x, y, k, r], i) => {
        a.set([x, y, roll(x, y) - 0.1, k], i * 4);
        b[i] = r;
      });
      ig.setAttribute("root", new T.InstancedBufferAttribute(a, 4));
      ig.setAttribute("spin", new T.InstancedBufferAttribute(b, 1));
      ig.instanceCount = spots.length;
      farm.put(
        ig,
        `attribute vec4 _tone,root;attribute float spin;uniform mat4 OWN;uniform float clock;varying vec4 A;varying float F;void main(){A=_tone;vec3 q=(OWN*vec4(position,1.)).xyz;float h=max(0.,q.z);q.x+=.012*h*sin(clock*.9+root.x+q.y);float c=cos(spin*.35),s=sin(spin*.35);q.xy=mat2(c,s,-s,c)*q.xy;q=q*root.w+root.xyz;F=q.y;${project}}`,
        `uniform float range;varying vec4 A;varying float F;void main(){vec3 c=baked(A)*range*1.55;c=mix(c,vec3(.24,.34,.34),smoothstep(16.,50.,F)*.22);put(c*vec3(1.08,1.,.62),1.);}`,
        { range: from.userData.range, OWN: from.matrix.clone() },
        { matrix: new T.Matrix4(), instanced: true },
      );
    }
    // Through the window at first; then the day opens out past its edges.
    opening(
      farm,
      plane(),
      standing(-60, 60, 0.09, -30, 60),
      `vec2 p=vec2(v.x*120.-60.,v.y*90.-30.);bool pane=abs(p.x)<5.5&&p.y>.0&&p.y<6.6;float ring=length((p-vec2(0.,3.3))*vec2(.8,1.));if(!pane&&ring>reach*(1.+.022*sin(atan(p.y-3.3,p.x)*5.+.6)+.012*sin(atan(p.y-3.3,p.x)*11.)))discard;`,
      { reach: day },
    );
    farm.portal.material.depthTest = false;
    // The board is drawn over the day. What closes it at the back, between
    // the fence and us, has to go once more.
    const back = standing(-5.5, 5.5, 0.09, 0, 6.6).premultiply(frames[1]);
    farm.more = [
      add(
        plane(),
        material(uvVertex, `void main(){gl_FragColor=vec4(0.);}`, {}, { colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 2, stencilFunc: T.EqualStencilFunc, stencilZPass: T.IncrementStencilOp }),
        2.3,
        back,
        farm.group,
      ),
      add(
        plane(),
        material(`void main(){vec3 q=position;${project}gl_Position.z=gl_Position.w*.9999999;}`, `void main(){gl_FragColor=vec4(0.,0.,0.,1.);}`, {}, { depthFunc: T.AlwaysDepth, stencilWrite: true, stencilRef: 3, stencilFunc: T.EqualStencilFunc, stencilZPass: T.DecrementStencilOp }),
        2.4,
        back,
        farm.group,
      ),
      // the logo still hangs in front of the view
      add(
        plane(),
        material(uvVertex, `void main(){gl_FragColor=vec4(0.);}`, {}, { colorWrite: false, depthFunc: T.AlwaysDepth, stencilWrite: true, stencilRef: 2, stencilFunc: T.EqualStencilFunc }),
        3.95,
        back,
        farm.group,
      ),
    ];
    // and nothing that shines in the street may shine over it
    farm.seal.material.vertexShader = farm.seal.material.vertexShader.replace(/}\s*$/, "gl_Position.z=-gl_Position.w*.9999;}");
    // the light on the edge of the day as it spreads over the night
    const rim = add(
      plane(),
      material(
        uvVertex,
        `uniform float reach;varying vec2 v;void main(){vec2 p=vec2(v.x*120.-60.,v.y*90.-30.);float a=atan(p.y-3.3,p.x);
 float d=length((p-vec2(0.,3.3))*vec2(.8,1.))-reach*(1.+.022*sin(a*5.+.6)+.012*sin(a*11.));float w=.35+reach*.05;
 float g=(d>0.?exp(-d/w)*.55:exp(d/(w*.6)))*smoothstep(3.3,4.3,reach)*(1.-smoothstep(40.,66.,reach))*step(1.,max(abs(p.x)-4.9,abs(p.y-3.25)-2.9));gl_FragColor=vec4(vec3(1.,.80,.46)*g*.75,1.);}`,
        { reach: 0 },
        { transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending },
      ),
      6,
      frames[1].clone().multiply(standing(-60, 60, 0.08, -30, 60)),
      farm.group,
    );
    rim.material.uniforms.reach = day;
  }

  // ---- 3. Inside the bag: a satin throat, then a round salon ----
  const bag = world(2),
    hall = { value: 0 };
  {
    const room = model(2, "room"),
      emit = model(2, "emit");
    const lamp = `uniform float hall;`;
    const a = bag.put(room.geometry, uvVertex, LIT + lamp + `void main(){put(lit1(v)*hall,1.);}`, { map: tex.maps["w2-room-on"], range: tex.light["w2-room-on"] }, { matrix: room.matrix });
    const b = bag.put(
      emit.geometry,
      `attribute vec4 _tone;varying vec4 A;void main(){A=_tone;vec3 q=position;${project}}`,
      `uniform float range,hall;varying vec4 A;void main(){put(baked(A)*range*hall,1.);}`,
      { range: emit.userData.range },
      { matrix: emit.matrix },
    );
    a.material.uniforms.hall = b.material.uniforms.hall = hall;
    // The lining: pleated satin from the zip down to the salon's ceiling. A
    // rounded rectangle at the top opens into an oval below.
    const NU = 552,
      NV = 30,
      silk = new T.PlaneGeometry(1, 1, NU, NV),
      at = silk.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const v = 0.5 - at.getY(i),
        th = -2 * PI * (at.getX(i) + 0.5),
        n = 9 - 6.6 * Math.min(1, v * 1.4),
        bow = (c) => Math.sign(c) * Math.abs(c) ** (2 / n);
      const x = bow(Math.cos(th)),
        y = bow(Math.sin(th)),
        fold = (0.045 + 0.085 * v) * sin(th * 46 + 1.2 * sin(v * 5 + th * 3)) * Math.min(1, v * 9);
      at.setXYZ(i, 3 + x * (1.8 + 2 * v ** 1.5 + fold), -1 + y * (0.655 + 2 * v ** 1.35 + fold) + 0.9 * v * v, 2.615 - 4.215 * v);
      silk.attributes.uv.setXY(i, fold / (0.045 + 0.085 * v), v);
    }
    const lining = bag.put(
      silk,
      uvVertex,
      `uniform vec3 seer;uniform float hall;varying vec2 v;void main(){
 vec3 n=normalize(cross(dFdx(M),dFdy(M))),e=normalize(seer-M);if(dot(n,e)<0.)n=-n;
 float d=v.y,fold=.5+.5*v.x,rim=exp(-d*7.5),low=smoothstep(.15,1.,d);
 float sheen=pow(1.-max(0.,dot(n,e)),2.2),h=n.z;
 vec3 wine=mix(vec3(.24,.012,.030),vec3(.46,.050,.075),fold);
 vec3 light=vec3(1.,.70,.52)*(.10+1.5*rim*(.55+.45*fold))+vec3(1.,.60,.47)*low*(.35+1.1*max(0.,-h+.25))*(.4+.9*fold);
 vec3 c=wine*light*1.1+vec3(1.,.56,.44)*sheen*(.05+.30*rim+.34*low)*(.25+.75*fold);
 put(c*mix(.55,1.,hall),1.);}`,
      {},
      { matrix: new T.Matrix4() },
    );
    lining.material.uniforms.seer = seer;
    lining.material.uniforms.hall = hall;
    for (let k = 0; k < 4; k++) {
      const m = model(2, "bag" + k);
      bag.put(m.geometry, uvVertex, LIT + lamp + `void main(){put(lit1(v)*hall,1.);}`, { map: tex.maps[`w2-bag${k}-on`], range: tex.light[`w2-bag${k}-on`] }, { matrix: m.matrix }).material.uniforms.hall = hall;
    }
    const logo = bag.put(
      plane(),
      uvVertex,
      `uniform sampler2D map;uniform float hall;varying vec2 v;void main(){vec4 t=texture2D(map,vec2(v.x,1.-v.y));put(pow(t.rgb,vec3(2.2))*.85*hall,t.a);}`,
      { map: tex.maps["logo-solarium"] },
      { matrix: standing(...tex.places.salon), order: 3.2, extras: OVER },
    );
    logo.material.uniforms.hall = hall;
    opening(bag, plane(), new T.Matrix4().makeTranslation(3, -1, 2.6).multiply(new T.Matrix4().makeScale(3.6, 1.31, 1)), `vec2 p=abs(v*2.-1.);if(pow(p.x,9.)+pow(p.y,9.)>1.)discard;`);
  }

  // ---- 4. The room that gets finished around you ----
  const home = { group: new T.Group() },
    build = { value: 0 },
    glow = { value: 0 };
  {
    inner.add(home.group);
    const list = tex.pieces,
      n = list.length,
      data = new Float32Array(n * 4 * 4);
    list.forEach(([delay, off, piv, size, rot], i) => {
      data.set([...off, delay], i * 4);
      data.set([...piv, 0], (n + i) * 4);
      data.set([...size, 0], (2 * n + i) * 4);
      data.set([...rot, 0], (3 * n + i) * 4);
    });
    const table = new T.DataTexture(data, n, 4, T.RGBAFormat, T.FloatType);
    table.needsUpdate = true;
    home.table = table;
    const assemble = `attribute float _pid;uniform sampler2D table;uniform mat4 OWN;uniform float build;varying float W;
vec3 settle(vec3 q){int i=int(_pid+.5);vec4 a=texelFetch(table,ivec2(i,0),0);vec3 piv=texelFetch(table,ivec2(i,1),0).xyz,size=texelFetch(table,ivec2(i,2),0).xyz,rot=texelFetch(table,ivec2(i,3),0).xyz;
 float u=clamp((build-a.w*.80)/.20,0.,1.);W=u;float e=1.-pow(1.-u,3.);vec3 r=q-piv;r*=mix(size,vec3(1.),e);
 vec3 t=rot*(1.-e);float c=cos(t.x),s=sin(t.x);r.yz=mat2(c,s,-s,c)*r.yz;c=cos(t.y);s=sin(t.y);r.xz=mat2(c,s,-s,c)*r.xz;return piv+r+a.xyz*(1.-e);}`;
    const fin = model(3, "fin"),
      emit = model(3, "emit");
    const frame = (m) => ({ OWN: { value: m }, table: { value: table }, build, glow });
    const o = add(
      fin.geometry,
      material(
        assemble + `varying vec2 v;varying vec3 H;void main(){v=uv;H=(OWN*vec4(position,1.)).xyz;vec3 q=settle(H);if(W<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}${project}}`,
        LIT + `uniform float glow;varying float W;varying vec3 H;void main(){vec3 c=lit1(v)*mix(.46,1.,glow);c=max(c,vec3(.17,.135,.095)*(1.-smoothstep(.06,.10,H.z))*(1.-glow));put(c*smoothstep(0.,.25,W),1.);}`,
        { map: tex.maps["w3-fin-on"], range: tex.light["w3-fin-on"] },
      ),
      0,
      frames[3],
      home.group,
    );
    const e = add(
      emit.geometry,
      material(
        assemble + `attribute vec4 _tone;varying vec4 A;void main(){A=_tone;vec3 q=settle((OWN*vec4(position,1.)).xyz);if(W<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}${project}}`,
        `uniform float range;varying vec4 A;varying float W;void main(){float k=W<.6?.03:W<.68?.7:W<.76?.15:mix(.4,1.,smoothstep(.76,1.,W));put(baked(A)*range*k,1.);}`,
        { range: emit.userData.range },
      ),
      0,
      frames[3],
      home.group,
    );
    for (const [x, m] of [[o, fin.matrix.clone()], [e, emit.matrix.clone()]]) Object.assign(x.material.uniforms, frame(m));
    home.group.visible = false;
  }

  const list = own.list;
  return {
    root: inner,
    list,
    home,
    set({ gym: g = 0, day: d = 0, near: n = 0, hall: h = 0, build: b = 0, glow: w = 0 }) {
      farm.look(n);
      run.value = g;
      day.value = d;
      hall.value = h;
      build.value = b;
      glow.value = w;
      home.group.visible = b > 0;
    },
    look(eye, height) {
      seer.value.copy(eye);
      gym.dust.material.uniforms.px.value = height;
    },
    dispose() {
      home.table.dispose();
    },
  };
}
