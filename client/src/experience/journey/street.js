import * as T from "three";
import { mesh, prefix, smooth, mix, sin, cos, PI } from "./core";
import { ads } from "./ads";
import { worlds } from "./worlds";

// The billboard that is still being made, and the street around it. The
// geometry and its light come from the approved Blender scenes: light is baked
// in layers (night, billboard lamps, each big sign), so every layer can be
// switched on by the scroll. All positions here are metres in the Blender
// scene's own axes (x right, y away, z up); one matrix places them in the book.
const range = (n) => Array.from({ length: n }, (_, i) => i);
const BULB = 11; // slot of the street lamps in the level table

const grade = `
uniform sampler2D curve;uniform float raw,dark;varying vec3 M;
vec3 film(vec3 c){
 vec3 t=clamp((log2(max(c,vec3(1e-6)))+12.47393)/16.5,0.,1.)*31.;
 float z=floor(t.b);vec2 s=vec2((t.r+.5)/1024.,(t.g+.5)/32.);
 return mix(texture2D(curve,s+vec2(z/32.,0.)).rgb,texture2D(curve,s+vec2(min(z+1.,31.)/32.,0.)).rgb,t.b-z);}
// Light stored as a square root. On a sliver of a triangle the value can run
// far out of range, and the wet road would smear that one pixel into a flare.
vec3 baked(vec4 v){vec3 c=min(max(v.rgb,0.),1.);return c*c;}
void put(vec3 c,float a){gl_FragColor=raw>.5?vec4(min(c,vec3(60.))*a,a):vec4(film(c)+(hash(gl_FragCoord.xy)-.5)/150.,a);}
uniform float lamp[6],lampX[6],flood;
float run(float x,float a,float b,float c,float xa,float xb,float xc){return mix(mix(a,b,smoothstep(xa,xb,x)),c,smoothstep(xb,xc,x));}
float odd(float x){return run(x,lamp[0],lamp[2],lamp[4],lampX[0],lampX[2],lampX[4]);}
float even(float x){return run(x,lamp[1],lamp[3],lamp[5],lampX[1],lampX[3],lampX[5]);}
float lit(float x){return .5*(odd(x)+even(x));}
// The night's own light. When the farm's day comes out of its billboard, the
// street just ahead of it catches the first sun.
uniform vec4 dawn;
vec3 dusk(){float d=length(M-dawn.xyz)-dawn.w;return dark*(vec3(1.)+vec3(46.,27.,9.)*smoothstep(3.,7.,dawn.w)*exp(-max(d,0.)/7.));}
#define night dusk()
`;
const place = `uniform mat4 local;varying vec3 M;`;
const project = `vec4 w=local*vec4(q,1.);M=w.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);`;

export function street(tex, { quality, small = false }) {
  const { info } = tex,
    { maps } = info,
    K = info.k;
  const town = new T.Group();
  // everything that is not inside one of the worlds
  const outside = new T.Group();
  town.add(outside);
  // metres -> book units, with the page plane in front of the board
  const place3 = new T.Matrix4().set(
    ...[1 / K, 0, 0, -info.BXc / K],
    ...[0, 0, 1 / K, -info.BC / K],
    ...[0, -1 / K, 0, info.YP / K],
    ...[0, 0, 0, 1],
  );
  const mirror = new T.Matrix4().makeScale(1, 1, -1);
  town.matrixAutoUpdate = false;
  town.matrix.copy(place3);
  const turn = new T.Matrix4().makeRotationZ(info.rm);
  const point = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(place3);

  const tops = info.lens.filter((l) => l.i > 4);
  const shared = {
    curve: tex.curve,
    raw: 0,
    dark: 0,
    dawn: new T.Vector4(),
    lamp: range(6).map(() => 0),
    lampX: tops.map((l) => l.at[0]),
    flood: 0,
    sign: new T.Vector4(),
    level: range(12).map(() => 0),
    clock: 0,
    turned: new T.Matrix3().setFromMatrix4(turn.clone().invert()),
    ground0: tex.ground0,
    ground1: tex.ground1,
    ground2: tex.ground2,
    plot: new T.Vector4(...info.ground),
  };
  const common = Object.fromEntries(Object.entries(shared).map(([k, value]) => [k, { value }]));
  function material(vertex, fragment, own = {}, extras = {}) {
    const m = new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: place + vertex,
      fragmentShader: prefix.replace("varying vec2 v; varying vec3 P,N;", "") + grade + fragment,
      ...extras,
    });
    m.uniforms = { local: { value: new T.Matrix4() }, ...common };
    for (const [k, value] of Object.entries(own)) m.uniforms[k] = { value };
    return m;
  }
  function add(geometry, mat, order = 0, matrix, parent = outside) {
    const o = mesh(parent, geometry, mat);
    if (matrix) {
      o.matrixAutoUpdate = false;
      o.matrix.copy(matrix);
      mat.uniforms.local.value.copy(matrix);
    }
    o.frustumCulled = false;
    o.renderOrder = order;
    return o;
  }
  const parts = {};
  tex.model.traverse((o) => {
    if (o.isMesh) parts[o.name] = o;
  });
  function baked(name, vertex, fragment, own, order, extras) {
    const from = parts[name];
    from.updateMatrix();
    return add(from.geometry, material(vertex, fragment, own, extras), order, from.matrix);
  }
  const v3 = (a) => new T.Vector3(...a);

  // Light that falls on the ground, looked up by position.
  const groundLight = `
uniform sampler2D ground0,ground1,ground2;uniform vec4 plot,sign;uniform mat3 turned;
uniform float g0;uniform vec3 g1,g2,t0,t1,t2,t3,t4;
vec3 fall(vec3 m,out vec2 p){
 p=(turned*m).xy;vec2 u=vec2((p.x-plot.x)/(plot.y-plot.x),(plot.w-p.y)/(plot.w-plot.z));
 vec3 a=texture2D(ground0,u).rgb,b=texture2D(ground1,u).rgb,c=texture2D(ground2,u).rgb;b*=b;c*=c;
 return a*a*g0*night+b.r*g1.r*sign.x*t0+b.g*g1.g*sign.y*t1+b.b*g1.b*sign.z*t2+c.r*g2.r*sign.w*t3+c.g*g2.g*lit(0.)*t4;}
`;
  const groundUniforms = () => ({
    g0: maps.ground0.R,
    g1: v3(maps.ground1.R),
    g2: v3([...maps.ground2.R, 0]),
    ...Object.fromEntries([...maps.ground1.T, ...maps.ground2.T].map((c, i) => ["t" + i, v3(c)])),
  });

  // ---- Sky ----
  const skyColor = `vec3 heaven(float up){return mix(vec3(.05,.09,.24),vec3(.006,.014,.055),clamp(up/.55,0.,1.))*.8;}`;
  const sky = mesh(
    outside,
    new T.SphereGeometry(150, 24, 16),
    material(
      `varying vec3 D;void main(){D=position;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;M=vec3(0.);}`,
      skyColor + `varying vec3 D;void main(){put(heaven(normalize(D).z)*night,1.);}`,
      {},
      { depthWrite: false, depthTest: false },
    ),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -20;

  // ---- Baked geometry: the ad's structure and the street ----
  const plain = `attribute vec4 _base;varying vec4 A;`;
  baked(
    "ad",
    plain + `attribute vec4 _show;varying vec4 B;void main(){A=_base;B=_show;vec3 q=position;${project}}`,
    `varying vec4 A,B;uniform float base,show;void main(){put(baked(A)*base*night+baked(B)*show*lit(M.x),1.);}`,
    { base: parts.ad.userData.base, show: parts.ad.userData.show },
  );
  const { tint } = parts.street.userData;
  baked(
    "street",
    plain + `attribute vec4 _glow;varying vec4 B;void main(){A=_base;B=_glow;vec3 q=position;${project}}`,
    `varying vec4 A,B;uniform float base,glow;uniform vec4 sign;uniform vec3 t0,t1,t2,t3;
void main(){vec4 lamps4=min(max(B,0.),1.);vec4 g=lamps4*lamps4*glow*sign;put((baked(A)*base*1.7+vec3(.0008,.0014,.0036))*night+g.x*t0+g.y*t1+g.z*t2+g.w*t3,1.);}`,
    {
      base: parts.street.userData.base,
      glow: parts.street.userData.glow,
      ...Object.fromEntries(tint.map((c, i) => ["t" + i, v3(c)])),
    },
  );
  baked(
    "emit",
    plain +
      `uniform float level[12];varying float L;void main(){A=_base;int i=int(_base.a*255.+.5);L=level[i>11?${BULB}:i];vec3 q=position;${project}}`,
    `varying vec4 A;varying float L;void main(){put(baked(A)*L,1.);}`,
  );
  const types = parts.emit.userData.types;

  // ---- The white board, its paint and its pencil lines ----
  const boardLight = `
uniform sampler2D board0,board1;uniform vec4 face;uniform float b0;uniform vec3 b1,o0,o1,o2;
vec3 shine(vec3 m){vec2 u=vec2((m.x+face.x)/(2.*face.x),(face.z-m.z)/(face.z-face.y));
 vec3 a=texture2D(board0,u).rgb,b=texture2D(board1,u).rgb;b*=b*b1;
 return a*a*b0*night+b.r*odd(m.x)*o0+b.g*even(m.x)*o1+b.b*flood*o2;}
`;
  const boardUniforms = () => ({
    board0: tex.board0,
    board1: tex.board1,
    face: new T.Vector4(info.BX, info.BZ0, info.BZ1, 0),
    b0: maps.board0.R,
    b1: v3(maps.board1.R),
    ...Object.fromEntries(maps.board1.T.map((c, i) => ["o" + i, v3(c)])),
  });
  const upright = (w, h, x, y, z) =>
    new T.Matrix4()
      .makeRotationX(PI / 2)
      .setPosition(x, y, z)
      .multiply(new T.Matrix4().makeScale(w, h, 1));
  const flatQuad = `void main(){vec3 q=position;${project}}`;
  add(
    new T.PlaneGeometry(1, 1),
    material(
      flatQuad,
      boardLight +
        `void main(){float g=.985+.03*noise(M.xz*vec2(3.,2.))+.02*(noise(M.xz*40.)-.5);put(shine(M)*vec3(.74,.735,.72)*g,1.);}`,
      boardUniforms(),
    ),
    0,
    upright(2 * info.BX, info.BZ1 - info.BZ0, 0, 0, (info.BZ0 + info.BZ1) / 2),
  );
  const decal = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 };
  baked(
    "decal",
    plain + `void main(){A=_base;vec3 q=position;${project}}`,
    boardLight +
      `varying vec4 A;void main(){vec3 e=shine(M);vec3 c=baked(A)*e;
 // wet paint keeps a soft sheen from the lamps above it
 c+=(1.-A.a)*e*.02*(.4+noise(M.xz*vec2(16.,1.6)));put(c,1.);}`,
    boardUniforms(),
    1,
    decal,
  );

  // ---- Wet road, pavement and markings ----
  const reflection = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const wetSurface = (paint) =>
    groundLight +
    skyColor +
    `uniform sampler2D mirror;uniform vec2 screen;uniform vec3 eye;uniform float kerb;
float cloud(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*noise(p);p=p*2.03+17.;w*=.5;}return a/.97;}
void main(){
 vec2 p;vec3 e=fall(M,p);vec3 view=eye-M;float far=length(view),up=view.z/far;
 bool path=M.z>.1;
 float wet=smoothstep(.36,.64,cloud(p*.17+3.));
 float rough=path?.62:mix(.27,.60,wet);
 vec3 albedo=${paint ? "vec3(.5,.5,.48)*(.5+.6*noise(p*vec2(5.,3.)))" : "path?vec3(.085,.085,.09):vec3(.022,.024,.03)"};
 float grit=noise(p*7.)*.5+noise(p*23.)*.5;albedo*=.8+.4*grit;
 if(path){
  vec2 t=vec2((abs(p.x)-kerb)/1.95,p.y/2.);vec2 f=abs(fract(t)-.5),d=fwidth(t);
  float gap=max(smoothstep(.5-.012-d.x,.5-.004,f.x),smoothstep(.5-.012-d.y,.5-.004,f.y));
  albedo*=1.-.55*gap*(1.-smoothstep(.06,.4,max(d.x,d.y)));albedo*=.86+.28*hash(floor(t));
 }
 vec3 c=albedo*e;
 vec2 at=gl_FragCoord.xy/screen;
 at+=(vec2(noise(p*vec2(3.,1.1)),noise(p*vec2(2.,.8)+9.))-.5)*vec2(.012,.03)*(.3+rough);
 vec4 r=vec4(0.);float total=0.;float reach=rough*(.07+.16*up);
 for(int i=-3;i<=3;i++){float s=float(i);float w=exp(-s*s*.16);r+=w*textureLod(mirror,at+vec2(0.,s*reach*.5),1.+rough*6.5);total+=w;}
 r/=total;
 vec3 back=r.rgb+heaven(up)*night*(1.-r.a);
 float f=(.03+.6*pow(1.-up,5.)*pow(1.-rough,2.3))*(.72+.5*cloud(p*vec2(1.3,.35)));
 put(c+back*f*(path?.35:1.),1.);
}`;
  const wetUniforms = () => ({
    ...groundUniforms(),
    mirror: reflection.texture,
    screen: new T.Vector2(1, 1),
    eye: new T.Vector3(),
    kerb: info.walk[0],
  });
  const slab = (x0, x1, y0, y1, z) =>
    turn
      .clone()
      .multiply(new T.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, z))
      .multiply(new T.Matrix4().makeScale(x1 - x0, y1 - y0, 1));
  const floors = [
    slab(-150, 150, -190, 140, 0),
    slab(-info.walk[1], -info.walk[0], -150, -11, 0.15),
    slab(info.walk[0], info.walk[1], -150, -11, 0.15),
  ].map((m, i) => {
    return add(
      new T.PlaneGeometry(1, 1),
      material(flatQuad, wetSurface(false), wetUniforms()),
      i ? -8 : -9,
      m,
    );
  });
  floors.push(baked("lines", flatQuad, wetSurface(true), wetUniforms(), -7, decal));

  // ---- The big signs: each one opens a world ----
  const stand = (x, y, z, yaw) =>
    turn
      .clone()
      .multiply(new T.Matrix4().makeTranslation(x, y, z))
      .multiply(new T.Matrix4().makeRotationZ((yaw * PI) / 180));
  info.stand = stand;
  const frames = info.big.map(([x, y, z, yaw]) => stand(x, y, z, yaw));
  const kit = { add, material, tex, info, frames, small };
  const boards = ads(kit);
  const inside = worlds(kit);
  town.add(inside.root);
  const signs = info.big.map(([x, y, z, , w, h], i) => {
    const at = frames[i],
      on = `sign[${i}]`;
    if (i === 3) return { at: new T.Vector3(x, y, z), on: 0 };
    // light that the neon leaves in the damp air
    const pad = 2.6;
    add(
      new T.PlaneGeometry(1, 1),
      material(
        `varying vec2 v;void main(){v=(uv-.5);vec3 q=position;${project}}`,
        `uniform vec4 sign;uniform vec2 size,span;varying vec2 v;void main(){vec2 d=abs(v*span)-size*.5;
 float s=abs(length(max(d,0.))+min(max(d.x,d.y),0.));float edge=smoothstep(0.,1.1,min(span.x*.5-abs(v.x*span.x),span.y*.5-abs(v.y*span.y)));
 float g=(.30*exp(-s*5.)+.10*exp(-s*1.25))*edge*${on};
 gl_FragColor=raw>.5?vec4(vec3(.02,.12,.8)*g*.5,0.):vec4(vec3(.09,.32,1.)*g,1.);}`,
        { size: new T.Vector2(w + 0.32, h + 0.32), span: new T.Vector2(w + 2 * pad, h + 2 * pad) },
        { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
      ),
      6,
      at.clone().multiply(upright(w + 2 * pad, h + 2 * pad, 0, -0.86, h / 2)),
    );
    return { at: new T.Vector3(x, y, z), on: 0 };
  });

  // ---- Glow around every lamp ----
  const glows = [];
  for (const l of info.lens) {
    const power = Math.max(...l.e);
    if (power > 1)
      glows.push({
        at: l.at,
        c: l.e.map((x) => 0.45 + (0.55 * x) / power),
        size: l.i > 4 ? 0.95 : 1.1,
        slot: l.i,
      });
  }
  for (const l of info.lights)
    if (l.k === "lamp") glows.push({ at: l.at, c: [1, 0.66, 0.36], size: 1.6, slot: BULB });
  const halo = new T.BufferGeometry(),
    hp = [],
    hc = [],
    hk = [],
    hi = [];
  glows.forEach((g, i) => {
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      hp.push(...g.at);
      hc.push(...g.c);
      hk.push(a, b, g.size, g.slot);
    }
    hi.push(...[0, 1, 2, 0, 2, 3].map((q) => q + 4 * i));
  });
  halo.setAttribute("position", new T.Float32BufferAttribute(hp, 3));
  halo.setAttribute("tone", new T.Float32BufferAttribute(hc, 3));
  halo.setAttribute("card", new T.Float32BufferAttribute(hk, 4));
  halo.setIndex(hi);
  add(
    halo,
    material(
      `attribute vec3 tone;attribute vec4 card;uniform float level[12];varying vec3 C;varying vec2 v;
void main(){M=vec3(0.);v=card.xy;C=tone*min(1.,level[int(card.w+.5)]*.12);vec4 p=modelViewMatrix*vec4(position,1.);
p.xy+=card.xy*card.z*${(1 / K).toFixed(6)};p.z+=${(0.35 / K).toFixed(6)};gl_Position=projectionMatrix*p;}`,
      `varying vec3 C;varying vec2 v;void main(){float d=length(v);float g=.55*pow(max(0.,1.-d),5.)+.17*pow(max(0.,1.-d),1.8);gl_FragColor=vec4(C*g,raw>.5?0.:1.);}`,
      {},
      { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
    ),
    7,
  );

  // ---- The book, only as the wet road sees it ----
  const ghost = add(
    new T.PlaneGeometry(1, 1),
    material(flatQuad, `void main(){put(vec3(1.05,.85,.70)*lit(M.x)+vec3(.02,.02,.03)*night,1.);}`),
    0,
    upright(2 * info.cw, 2 * info.ch, info.BXc, info.YP - 0.2, info.BC),
  );
  ghost.visible = false;

  // ---- People at work: three key poses each, light baked on the first ----
  const crew = baked(
    "people",
    plain +
      `attribute vec4 _show;attribute vec3 _mid,_end;uniform float act[12];varying vec4 B;
void main(){A=_base;B=_show;float k=act[int(_base.a*255.+.5)];
vec3 q=position*(1.-k)*(1.-2.*k)+_mid*4.*k*(1.-k)+_end*k*(2.*k-1.);${project}}`,
    `varying vec4 A,B;uniform float base,show;void main(){put(baked(A)*base*night+baked(B)*show*lit(clamp(M.x,lampX[0],lampX[5])),1.);}`,
    { base: parts.people.userData.base, show: parts.people.userData.show, act: range(12).map(() => 0) },
  );
  const { pivot } = parts.letter.userData;
  const letter = baked(
    "letter",
    plain +
      `attribute vec4 _show;varying vec4 B;uniform vec3 pivot;uniform vec2 sway;
void main(){A=_base;B=_show;vec3 q=position;vec4 w=local*vec4(q,1.);
float drop=clamp((pivot.z-w.z)/6.,0.,1.4);w.xy+=sway*drop;M=w.xyz;
gl_Position=projectionMatrix*viewMatrix*hang*w;}`.replace(
        "uniform vec3 pivot",
        "uniform mat4 hang;uniform vec3 pivot",
      ),
    `varying vec4 A,B;uniform float base,show;void main(){put(baked(A)*base*night+baked(B)*show*lit(M.x),1.);}`,
    {
      base: parts.letter.userData.base,
      show: parts.letter.userData.show,
      pivot: v3(pivot),
      sway: new T.Vector2(),
      hang: new T.Matrix4(),
    },
  );

  // ---- Passers-by ----
  const walkers = info.walkers,
    stroll = new T.InstancedBufferGeometry();
  stroll.index = parts.walker.geometry.index;
  for (const [name, a] of Object.entries(parts.walker.geometry.attributes)) stroll.setAttribute(name, a);
  stroll.instanceCount = walkers.length;
  const spot = new T.InstancedBufferAttribute(new Float32Array(walkers.length * 4), 4),
    gait = new T.InstancedBufferAttribute(new Float32Array(walkers.length * 2), 2);
  stroll.setAttribute("spot", spot);
  stroll.setAttribute("gait", gait);
  parts.walker.updateMatrix();
  const heights = range(8).map((i) => (i ? `_k${i}` : "position"));
  add(
    stroll,
    material(
      plain +
        `attribute vec3 ${heights.slice(1).join(",")};attribute vec4 spot;attribute vec2 gait;uniform mat4 pose,street;varying vec3 N,F;
float near(float i){float d=abs(mod(gait.x-i+4.,8.)-4.);return d<1.?(1.5*d-2.5)*d*d+1.:d<2.?((-.5*d+2.5)*d-4.)*d+2.:0.;}
void main(){A=_base;vec3 q=${heights.map((n, i) => `near(${i}.)*${n}`).join("+")};q=(pose*vec4(q,1.)).xyz;
float c=cos(spot.w),s=sin(spot.w);mat2 r=mat2(c,s,-s,c);q.xy=r*q.xy;N=_base.rgb*2.-1.;N.xy=r*N.xy;
vec4 w=street*vec4(q+spot.xyz,1.);F=(street*vec4(spot.xyz,1.)).xyz;M=w.xyz;gl_Position=projectionMatrix*modelViewMatrix*w;}`,
      groundLight +
        `varying vec4 A;varying vec3 N,F;varying float shade;uniform vec3 coat[4],legs[3],flesh[3];flat varying float who;
void main(){vec2 p;vec3 e=fall(F,p);int m=int(A.a*255.+.5),k=int(who+.5);
 vec3 c=m<2?flesh[k%3]:m==2?legs[(k+2)%3]:m==3?coat[k%4]:m==4?vec3(.01):vec3(.015,.011,.009);
 vec3 n=normalize(N);put(c*(e*(.55+.35*n.z)+vec3(.010,.018,.045)*night*(1.+n.z)),1.);}`.replace(
          "varying float shade;",
          "",
        ),
      {
        ...groundUniforms(),
        pose: parts.walker.matrix.clone(),
        street: turn,
        coat: [
          [0.02, 0.024, 0.035],
          [0.1, 0.075, 0.05],
          [0.035, 0.05, 0.1],
          [0.12, 0.11, 0.1],
        ].map(v3),
        legs: [
          [0.045, 0.05, 0.075],
          [0.13, 0.105, 0.07],
          [0.03, 0.035, 0.045],
        ].map(v3),
        flesh: [
          [0.42, 0.23, 0.14],
          [0.28, 0.14, 0.08],
          [0.5, 0.3, 0.2],
        ].map(v3),
      },
    ),
  );
  const walkerMaterial = outside.children.at(-1).material;
  walkerMaterial.vertexShader = walkerMaterial.vertexShader
    .replace("varying vec3 N,F;", "varying vec3 N,F;flat varying float who;")
    .replace("void main(){A=_base;", "void main(){A=_base;who=gait.y;");
  walkers.forEach((w, i) => gait.setY(i, w.k));
  // soft contact on the ground
  const feet = new T.InstancedBufferGeometry();
  feet.copy(new T.PlaneGeometry(1.1, 1.1));
  feet.instanceCount = walkers.length;
  feet.setAttribute("spot", spot);
  const shadows = add(
    feet,
    material(
      `attribute vec4 spot;uniform mat4 street;varying vec2 v;void main(){v=uv*2.-1.;vec4 w=street*vec4(position+spot.xyz+vec3(0.,0.,.012),1.);M=w.xyz;gl_Position=projectionMatrix*modelViewMatrix*w;}`,
      `varying vec2 v;void main(){gl_FragColor=vec4(0.,0.,0.,.55*pow(max(0.,1.-length(v)),1.4));}`,
      { street: turn },
      { transparent: true, depthWrite: false, ...decal },
    ),
    -6,
  );
  floors.push(shadows);

  // Where the passers-by are after t seconds. Everyone keeps to a loop that
  // starts and ends where the camera cannot see it.
  const pace = 1.22,
    stride = 1.5;
  function wander(t) {
    walkers.forEach((w, i) => {
      const a = (w.yaw * PI) / 180,
        dx = sin(a),
        dy = -cos(a),
        across = Math.abs(dx) > 0.7;
      const [lo, hi] = across ? [-info.walk[1] + 1, info.walk[1] - 1] : [info.ground[2] + 2, -13];
      const from = across ? w.x : w.y,
        way = across ? Math.sign(dx) : Math.sign(dy),
        loop = hi - lo;
      const at = lo + ((((from - lo + way * pace * t) % loop) + loop) % loop);
      const x = across ? at : w.x,
        y = across ? w.y : at;
      const kerb = Math.abs(x) > info.walk[0] - 0.2 ? 0.15 : 0;
      const seen = across ? 1 : smooth(-13, -15, y);
      spot.setXYZW(i, x, y, seen > 0.02 ? kerb : -5, a);
      gait.setX(i, (((t * pace) / stride) * 8 + i * 2.7 + 0.0001) % 8);
    });
    spot.needsUpdate = gait.needsUpdate = true;
  }

  // A lamp that strikes: two short flashes, then it holds.
  const strike = (u) =>
    u <= 0
      ? 0
      : u >= 1
        ? 1
        : u < 0.16
          ? 0.5 * smooth(0, 0.05, u)
          : u < 0.3
            ? 0.08
            : u < 0.42
              ? 0.75
              : mix(0.22, 1, smooth(0.42, 1, u));

  const u = common;
  function setLights({ night, lamps, flood, reach, lights = [1, 1, 1, 1], state = null }) {
    u.dark.value = night;
    lamps.forEach((v, i) => (u.lamp.value[i] = strike(v)));
    u.flood.value = strike(flood);
    // a sign comes on once the camera has passed behind it
    signs.forEach((s, i) => {
      s.on = strike((reach + s.at.y - 7) / 9) * lights[i];
      boards.boards[i].on.value = s.on;
      // the open day of the farm also falls on the street in front of it
      u.sign.value.setComponent(i, s.on * (i === 1 && state?.active === 1 ? 1 + 0.9 * smooth(4, 16, state.day) : 1));
    });
    boards.posters.forEach(({ y, on }) => (on.value = smooth(5, 11, reach + y)));
    const level = u.level.value;
    level[0] = parts.emit.userData.base * night;
    for (const l of info.lens)
      level[l.i] = (types[l.i] || 0) * (l.i > 4 ? u.lamp.value[l.i - 5] : u.flood.value) + 0.01 * night;
    level[BULB] = (types[40] || 0) * night;
  }
  const ease = (x) => 0.5 - 0.5 * cos(x);
  function live(t) {
    u.clock.value = t;
    const act = crew.material.uniforms.act.value;
    // roller up and down with a pause to load it; small work for the others
    const cycle = (t * 0.17) % 1;
    act[0] =
      cycle < 0.82
        ? ease((cycle / 0.82) * PI * 6) * smooth(0, 0.06, cycle) * (1 - smooth(0.76, 0.82, cycle))
        : 0;
    act[1] = 0.6 * ease(t * 0.9);
    act[2] = 0.6 * ease(t * 0.9 + 0.7);
    act[3] = ease(t * 0.55) * (0.6 + 0.4 * sin(t * 0.21));
    act[4] = 0.5 + 0.42 * sin(t * 0.83);
    act[5] = ease(t * 0.9 - 0.5);
    act[6] = ease(t * 0.23);
    act[7] = ease(t * 0.19 + 2);
    act[8] = ease(t * 0.21 + 4);
    letter.material.uniforms.sway.value.set(
      0.085 * sin(t * 0.9) * (0.7 + 0.3 * sin(t * 0.37)),
      0.02 * sin(t * 1.31),
    );
    wander(t);
  }
  setLights({ night: 0, lamps: [0, 0, 0, 0, 0, 0], flood: 0, reach: 0 });
  live(0);

  // ---- Visits: which world is open, and how far the camera is into it ----
  const visit = { inside: false },
    sun = new T.Vector3(0, 0, 3.3).applyMatrix4(frames[1]).toArray();
  function enter(state, passed = false) {
    const i = state ? state.active : -1;
    boards.pose(state || {});
    inside.set(state || {});
    boards.clear(!(i === 3 && state.build > 0.72));
    inside.list.forEach((w) => {
      // the gym shows red behind its door even from the street
      w.group.visible = w.i === i ? w.i !== 1 || state.far > 0 : w.i === 0 && boards.boards[0].on.value > 0.02;
      w.enter(w.i === i && passed);
    });
    // the farm's day covers whatever stands in front of it, except its own board
    const open = i === 1 && state.far > 0;
    u.dawn.value.set(...sun, open ? state.day : 0);
    for (const o of Object.values(boards.boards[1].parts)) o.renderOrder = open ? 2.2 : 0;
    visit.inside = passed && i < 3;
  }

  const settle = () => (town.matrixWorldNeedsUpdate = true);
  const eye = new T.Vector3(),
    back = place3.clone().invert(),
    size = new T.Vector2();
  function draw(gl, cam) {
    eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(back);
    sky.position.copy(eye);
    boards.draw(eye, place3);
    inside.look(eye, size.y);
    gl.getDrawingBufferSize(size);
    outside.visible = !visit.inside;
    if (visit.inside) return;
    letter.material.uniforms.hang.value.copy(place3);
    const scale = [0.5, 0.5, 0.35, 0.25][quality],
      w = Math.max(1, Math.round(size.x * scale)),
      h = Math.max(1, Math.round(size.y * scale));
    if (reflection.width !== w || reflection.height !== h) reflection.setSize(w, h);
    for (const f of floors) {
      const { uniforms } = f.material;
      if (uniforms.eye) {
        uniforms.eye.value.copy(eye);
        uniforms.screen.value.copy(size);
      }
      f.visible = false;
    }
    // The street upside down, as the road shows it. Worlds are not in it:
    // it has no stencil to look through, only the light at the opening.
    inside.root.visible = false;
    boards.farm.visible = true;
    sky.visible = false;
    ghost.visible = true;
    town.matrix.multiplyMatrices(place3, mirror);
    settle();
    letter.material.uniforms.hang.value.copy(town.matrix);
    boards.draw(eye, town.matrix, true);
    u.raw.value = 1;
    gl.getClearColor(clear);
    const alpha = gl.getClearAlpha();
    gl.setClearColor(0, 0);
    gl.setRenderTarget(reflection);
    gl.render(town, cam);
    gl.setRenderTarget(null);
    gl.setClearColor(clear, alpha);
    u.raw.value = 0;
    town.matrix.copy(place3);
    settle();
    letter.material.uniforms.hang.value.copy(place3);
    boards.draw(eye, place3);
    inside.root.visible = true;
    boards.farm.visible = !inside.list[1].group.visible;
    for (const f of floors) f.visible = true;
    sky.visible = true;
    ghost.visible = false;
  }
  const clear = new T.Color();
  return {
    root: town,
    signs,
    frames,
    enter,
    visit,
    lampCount: boards.lampCount,
    // which of the big boards a ray meets first, or -1
    pick(ray) {
      let best = -1,
        least = Infinity;
      frames.forEach((f, i) => {
        const back = place3.clone().multiply(f).invert(),
          o = ray.origin.clone().applyMatrix4(back),
          d = ray.direction.clone().transformDirection(back),
          far = -o.y / d.y;
        if (!(far > 0) || o.y > 0) return;
        const x = o.x + d.x * far,
          z = o.z + d.z * far;
        if (Math.abs(x) < 5.8 && z > -0.8 && z < 7 && far < least) [least, best] = [far, i];
      });
      return best;
    },
    metres: 1 / K,
    point,
    setLights,
    live,
    draw,
    dispose() {
      reflection.dispose();
      inside.dispose();
    },
  };
}
