import * as T from "three";
import shapes from "./media/book/geometry.json";
import { mesh, shade, smooth, mix, clamp, disposeTree, view, PI, sin, cos } from "./core";
import { zero } from "./zero";
import { street } from "./street";
import { cover, mend } from "./cover";
import { stations, between, SPAN, STOPS } from "./route";

// The book is the owner's artwork, not a redraw. The plate (cover, page block,
// table, light) is the reference picture itself, projected from the camera that
// was solved from its page outlines. The pages are real curved surfaces that
// land on the printed ones, so they can turn, bend and open.
const N = 48,
  ROWS = 20;
const LAYOUTS = {
  // plate: the picture's window in reference pixels. win: the hero print on
  // the first right page. art: artwork pixels to page coordinates.
  spread: {
    shape: "desktop",
    plate: [-330, -70, 1920, 1080],
    seam: [844, 832, 904, 1142],
    win: [0.052, 0.043, 0.95, 0.757],
    art: [1 / 1600, 0, 1 / 1680, 0],
  },
  page: {
    shape: "phone",
    plate: [1080, -60, 780, 1060],
    seam: [0, 0, 0, 0],
    win: [0.11, 0.222, 0.935, 0.765],
    art: [1 / 1600, 0, 0.5467 / 1680, 0.407],
  },
};
export const layoutFor = (aspect) => (aspect >= 1 ? "spread" : "page");
function framing(layout, aspect) {
  if (layout === "spread") {
    const h = Math.max(837, 1330 / aspect);
    return { x: 694 - 0.02 * h * aspect, y: 503, h };
  }
  return { x: 1456, y: 474, h: Math.max(770, 424 / aspect) };
}
function knots(ang, s) {
  const t = clamp(s) * (ang.length - 1),
    k = Math.min(ang.length - 2, Math.floor(t));
  return mix(ang[k], ang[k + 1], t - k);
}

const pagePaint = `
uniform sampler2D map,back,live,shadowMap,holeMask;
uniform vec4 win,crop,art;
uniform float side,liveOn,print,bent,hole,spreadAmt,lift,dim;
varying vec2 rest;
float lamp(vec3 n){return .46+.60*max(0.,dot(n,normalize(vec3(-.34,.42,.84))))+.10*pow(max(0.,dot(n,normalize(vec3(-.1,.3,.95)))),24.);}
void main(){
 bool face=gl_FrontFacing;
 vec2 p=vec2(v.x,1.-v.y);
 vec3 c,n0,n=normalize(N);
 if(side<0.){
  if(n.z<0.)n=-n;
  c=texture2D(map,vec2(1.-p.x,v.y)).rgb;n0=vec3(sin(rest.y),0.,cos(rest.y));
 }else if(!face){
  n=-n;
  c=texture2D(back,vec2(1.-p.x,v.y)).rgb;n0=vec3(sin(rest.y),0.,cos(rest.y));
 }else{
  n0=vec3(-sin(rest.x),0.,cos(rest.x));
  c=texture2D(map,v).rgb;
  if(liveOn>.5){
   vec2 w=(p-win.xy)/(win.zw-win.xy);
   vec2 fw=fwidth(w);vec2 e=smoothstep(vec2(0.),fw,w)*smoothstep(vec2(0.),fw,1.-w);
   vec3 h=texture2D(live,vec2(mix(crop.x,crop.z,w.x),1.-mix(crop.y,crop.w,w.y))).rgb;
   float tooth=.5+.5*noise(p*vec2(900.,1500.));
   vec3 printed=h*(.955+.05*tooth)*(1.-.2*bell(p.x,.06))+vec3(.016,.012,.01);
   c=mix(c,mix(h,printed,print),e.x*e.y);
  }
  if(hole>.5){
   vec2 a=vec2((p.x-art.y)/art.x/1600.,(p.y-art.w)/art.z/1680.);
   a.y=(a.y*1680.+200.)/1880.;
   if(a.y>0.&&a.y<1.&&texture2D(holeMask,vec2(a.x,1.-a.y)).r>.5)discard;
  }
 }
 // The artwork already holds the light of the resting page. A moving page
 // only adds the difference between its light now and its light at rest.
 c*=mix(1.,clamp(lamp(n)/lamp(n0),.3,1.22),bent);
 c+=vec3(.16,.10,.06)*lift*pow(1.-abs(n.z),2.)*(.4+.6*v.x);
 c*=1.-lift*.34*bell(p.x,.05);
 if(spreadAmt>0.){
  vec4 k=texture2D(shadowMap,vec2(.5,v.y));
  float reach=(side>0.?k.r:k.g)*1.5;
  float soft=.03+.26*spreadAmt;
  c*=1.-.54*spreadAmt*(1.-smoothstep(reach-soft*.45,reach+soft,p.x))*smoothstep(0.,.05,reach);
 }
 gl_FragColor=vec4(c*mix(vec3(.30,.33,.46),vec3(1.),dim),1.);
}`;
const pageVertex = `attribute vec2 restAngle;varying vec2 v,rest;varying vec3 P,N;
void main(){v=uv;rest=restAngle;vec4 p=modelMatrix*vec4(position,1.);P=p.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`;

export function book(aspect, tex, quality = 0, ending = "street") {
  const layout = layoutFor(aspect),
    L = LAYOUTS[layout],
    G = shapes[L.shape],
    H = G.H,
    R = G.right,
    mirrored = !G.left,
    LFT = G.left || R,
    portrait = layout === "page";
  const root = new T.Scene(),
    cam = new T.PerspectiveCamera(40, aspect, 0.004, 60);
  root.background = new T.Color(0x02040b);
  const target = new T.WebGLRenderTarget(1, 1, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  target.texture.anisotropy = 8;

  // ---- The camera solved from the reference ----
  const [yaw, pitch, roll, dist, tx, ty, fov] = G.cam;
  const F = new T.Vector3(sin(yaw) * cos(pitch), -sin(pitch), cos(yaw) * cos(pitch)).normalize();
  const r0 = new T.Vector3(0, 1, 0).cross(F).normalize(),
    u0 = F.clone().cross(r0);
  const Rx = r0.clone().multiplyScalar(cos(roll)).addScaledVector(u0, sin(roll)),
    Uy = u0.clone().multiplyScalar(cos(roll)).addScaledVector(r0, -sin(roll));
  const aim = new T.Vector3(tx, ty, 0),
    eye0 = aim.clone().addScaledVector(F, dist);
  const focal = G.size[1] / 2 / Math.tan((fov * PI) / 360);
  const basis = new T.Matrix4().makeBasis(Rx, Uy, F),
    restQ = new T.Quaternion().setFromRotationMatrix(basis);

  // ---- Resting page surfaces ----
  function curve(side, bend) {
    const x = [0],
      z = [0];
    for (let i = 0; i < N; i++) {
      const a = knots(side.ang, (i + 0.5) / N) * bend;
      x.push(x[i] + (cos(a) * side.w) / N);
      z.push(z[i] + (sin(a) * side.w) / N);
    }
    return { x, z };
  }
  // The last few pixels between the solved surface and the drawn page edge,
  // as a world offset parallel to the reference picture plane.
  const correct = (side, sign) => {
    const c = curve(side, 1),
      out = [];
    for (let j = 0; j <= ROWS; j++)
      for (let i = 0; i <= N; i++) {
        const v = j / ROWS,
          p = new T.Vector3(sign * c.x[i], H * (0.5 - v), c.z[i]);
        const own = mirrored && sign < 0 ? 0 : i,
          k = mirrored && sign < 0 ? 1 - smooth(0, 0.25, i / N) : 1;
        const dx = mix(side.top[own][0], side.bot[own][0], v) * k,
          dy = mix(side.top[own][1], side.bot[own][1], v) * k;
        const w = -p.sub(eye0).dot(F) / focal;
        out.push(
          Rx.clone()
            .multiplyScalar(dx * w)
            .addScaledVector(Uy, -dy * w),
        );
      }
    return out;
  };
  const fixR = correct(R, 1),
    fixL = correct(LFT, -1);
  const heightOf = (c) => (x) => {
    if (x >= c.x[N]) return 0;
    let i = 0;
    while (i < N - 1 && c.x[i + 1] < x) i++;
    return mix(c.z[i], c.z[i + 1], clamp((x - c.x[i]) / (c.x[i + 1] - c.x[i] || 1)));
  };
  const restR = curve(R, 1),
    overR = heightOf(restR),
    overL = heightOf(curve(LFT, 1));

  const cast = new Uint8Array((ROWS + 1) * 4),
    castMap = new T.DataTexture(cast, 1, ROWS + 1);
  castMap.minFilter = castMap.magFilter = T.LinearFilter;
  function page(map, side, order, extra) {
    const geo = new T.PlaneGeometry(1, 1, N, ROWS),
      n = geo.attributes.position.count,
      rest = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const u = (i % (N + 1)) / N;
      rest[2 * i] = knots(R.ang, u);
      rest[2 * i + 1] = knots(LFT.ang, u);
    }
    geo.setAttribute("restAngle", new T.BufferAttribute(rest, 2));
    const m = shade(pagePaint, {
      map,
      back: map,
      live: target.texture,
      shadowMap: castMap,
      holeMask: tex.mask,
      win: new T.Vector4(...L.win),
      crop: new T.Vector4(0, 0, 1, 1),
      art: new T.Vector4(...L.art),
      side,
      liveOn: 0,
      print: 0,
      bent: 1,
      hole: 0,
      spreadAmt: 0,
      lift: 0,
      dim: 1,
      ...extra,
    });
    m.vertexShader = pageVertex;
    const o = mesh(root, geo, m);
    o.frustumCulled = false;
    o.renderOrder = order;
    return o;
  }
  const left1 = page(tex.left1, -1, 2),
    right2 = page(tex.right2, 1, 2),
    sheet = page(tex.right1, 1, 4, { back: tex.left2, liveOn: 1 });
  for (const o of [left1, right2]) {
    o.material.polygonOffset = true;
    o.material.polygonOffsetFactor = 1;
    o.material.polygonOffsetUnits = 6;
  }
  // Paper has thickness: a thin lit edge follows the three free sides.
  const ids = [];
  for (let i = 0; i < N; i++) ids.push(i);
  for (let j = 0; j < ROWS; j++) ids.push(j * (N + 1) + N);
  for (let i = N; i >= 0; i--) ids.push(ROWS * (N + 1) + i);
  const edge = mesh(
    root,
    new T.PlaneGeometry(1, 1, ids.length - 1, 1),
    shade("void main(){gl_FragColor=vec4(vec3(.86,.75,.65)*(.72+.34*v.y),1.);}"),
  );
  edge.frustumCulled = false;
  edge.renderOrder = 5;

  function lay(o, side, sign, bend, fix) {
    const c = curve(side, bend),
      pos = o.geometry.attributes.position;
    for (let j = 0, k = 0; j <= ROWS; j++)
      for (let i = 0; i <= N; i++, k++) {
        const f = fix[k];
        pos.setXYZ(k, sign * c.x[i] + f.x * bend, H * (0.5 - j / ROWS) + f.y * bend, c.z[i] + f.z * bend);
      }
    pos.needsUpdate = true;
    o.geometry.computeVertexNormals();
  }
  let lastBend = -1,
    lastTurn = -1;
  function pose3d(bend, t) {
    if (bend === lastBend && t === lastTurn) return;
    if (bend !== lastBend) {
      lay(left1, LFT, -1, bend, fixL);
      lay(right2, R, 1, bend, fixR);
    }
    lastBend = bend;
    lastTurn = t;
    const flat = t < 1e-4 || t > 1 - 1e-4,
      pos = sheet.geometry.attributes.position,
      air = flat ? 0 : sin(PI * t),
      w = mix(R.w, LFT.w, t),
      wR = 1 - smooth(0, 0.3, t),
      wL = smooth(0.7, 1, t);
    for (let j = 0, k = 0; j <= ROWS; j++) {
      const v = j / ROWS;
      let x = 0,
        z = 0,
        lo = 0,
        hi = 0;
      for (let i = 0; i <= N; i++, k++) {
        if (i) {
          const s = (i - 0.5) / N;
          // The free edge leads while the sheet is lifted, then drags behind
          // as it comes down; the lower corner goes first. Curvature stays
          // continuous from the binding to the edge.
          const drive =
            t + 0.3 * sin(2 * PI * t) * (s - 0.35) + air * (0.13 * (s - 0.5) + 0.075 * (v - 0.5) * (0.4 + s));
          const f = flat ? Math.round(t) : clamp(mix(smooth(-0.02, 1.02, drive), t, 0.12));
          const a = mix(knots(R.ang, s) * bend, PI - knots(LFT.ang, s) * bend, f);
          x += (cos(a) * w) / N;
          z += (sin(a) * w) / N;
        }
        const under = (x >= 0 ? overR(x) : overL(-x)) * bend,
          Z = flat ? z : Math.max(z, under + 0.004 * air),
          a = fixR[k],
          b = fixL[k];
        pos.setXYZ(
          k,
          x + (a.x * wR + b.x * wL) * bend,
          H * (0.5 - v) + (a.y * wR + b.y * wL) * bend,
          Z + (a.z * wR + b.z * wL) * bend + 0.0006,
        );
        hi = Math.max(hi, x + (Z - under) * 0.42);
        lo = Math.min(lo, x - (Z - under) * 0.1);
      }
      const q = 4 * (ROWS - j);
      cast[q] = Math.min(255, (hi / R.w / 1.5) * 255);
      cast[q + 1] = Math.min(255, (-lo / LFT.w / 1.5) * 255);
      cast[q + 3] = 255;
    }
    castMap.needsUpdate = true;
    pos.needsUpdate = true;
    sheet.geometry.computeVertexNormals();
    const e = edge.geometry.attributes.position,
      n = sheet.geometry.attributes.normal;
    ids.forEach((id, i) => {
      for (let q = 0; q < 2; q++) {
        const d = q ? -0.0035 : 0.0008;
        e.setXYZ(
          q * ids.length + i,
          pos.getX(id) + d * n.getX(id),
          pos.getY(id) + d * n.getY(id),
          pos.getZ(id) + d * n.getZ(id),
        );
      }
    });
    e.needsUpdate = true;
    for (const o of [left1, right2]) o.material.uniforms.spreadAmt.value = air;
    sheet.material.uniforms.lift.value = air;
  }

  // ---- The reference plate ----
  const picture = {
    seam: new T.Vector4(...L.seam),
    pixels: new T.Vector2(tex.plate.image.width, tex.plate.image.height),
  };
  const plate = mesh(
    root,
    new T.PlaneGeometry(60, 40),
    shade(
      mend +
        `uniform sampler2D map;uniform vec2 pixels;uniform mat4 rest;uniform vec4 frame;uniform vec2 centre;uniform float focal,dim;
 void main(){
 vec4 q=rest*vec4(P,1.);vec2 px=centre+vec2(q.x,-q.y)*focal/(-q.z);
 vec2 w=(px-frame.xy)/frame.zw;vec2 o=max(vec2(0.),abs(w-.5)-.5);
 vec3 c=whole(texture2D(map,vec2(clamp(w.x,0.,1.),1.-clamp(w.y,0.,1.))).rgb,w*pixels);
 c*=exp(-7.*length(o));
 c+=(hash(gl_FragCoord.xy)-.5)*.012;
 gl_FragColor=vec4(c*dim,1.);}`,
      {
        map: tex.plate,
        rest: basis.clone().setPosition(eye0).invert(),
        frame: new T.Vector4(...L.plate),
        centre: new T.Vector2(G.size[0] / 2, G.size[1] / 2),
        focal,
        dim: 1,
        ...picture,
        mended: 0,
      },
      { depthWrite: false },
    ),
  );

  // ---- The hero: first the whole screen, then the print ----
  const win = [L.win[0] * R.w, H * (0.5 - L.win[1]), L.win[2] * R.w, H * (0.5 - L.win[3])];
  const winAspect = (win[2] - win[0]) / (win[1] - win[3]);
  // The print is the approved hero itself, cropped around the monument.
  const wide = smooth(0.91, 1.66, aspect);
  let ch = Math.min(mix(0.96, 0.93, wide), aspect / winAspect);
  const cw = (ch * winAspect) / aspect,
    cx = Math.max(0, Math.min(1 - cw, mix(0.503, 0.556, wide) - cw / 2)),
    cy = Math.max(0, Math.min(1 - ch, mix(0.475, 0.515, wide) - ch / 2));
  const crop = [cx, cy, cx + cw, cy + ch];
  sheet.material.uniforms.crop.value.set(...crop);
  const vw = (win[2] - win[0]) / cw,
    vh = vw / aspect,
    vx = win[0] - cx * vw + vw / 2,
    vy = win[1] + cy * vh - vh / 2;
  const veil = mesh(
    root,
    new T.PlaneGeometry(vw, vh),
    shade(
      `uniform sampler2D live;uniform vec4 crop;uniform float gone;
 void main(){
 vec2 p=vec2(v.x,1.-v.y);
 vec2 o=max(crop.xy-p,p-crop.zw)/max(vec2(.001),max(crop.xy,1.-crop.zw));
 float d=max(0.,max(o.x,o.y))+.1*(.6*noise(p*vec2(9.,6.))+.4*noise(p*vec2(38.,26.))-.5);
 float cut=1.2-gone*1.4;
 float a=1.-smoothstep(cut-.16,cut,d);
 vec3 c=texture2D(live,v).rgb;
 float lip=bell(d-cut+.1,.05)*step(.02,d);
 c=mix(c,c*.55+vec3(.5,.43,.37),lip*.35);
 gl_FragColor=vec4(c,a);}`,
      { live: target.texture, crop: new T.Vector4(...crop), gone: 0 },
      { transparent: true, depthWrite: false, depthTest: false },
    ),
    vx,
    vy,
    0.0008,
  );
  veil.renderOrder = 8;

  const hall = ending === "hall" ? blueHall() : null,
    town = hall ? null : street(tex.street, { quality, small: aspect < 1 });
  if (hall) root.add(hall.world.root);
  else root.add(town.root);

  // ---- The ZERO world ----
  function blueHall() {
    const [ax, bx, ay, by] = L.art;
    const place = (X, Y) => {
      const u = X * ax + bx,
        v = Y * ay + by,
        t = clamp(u) * N,
        i = Math.min(N - 1, Math.floor(t)),
        f = t - i,
        s = clamp(v) * ROWS,
        j = Math.min(ROWS - 1, Math.floor(s));
      const row = (b) => fixR[b * (N + 1) + i].clone().lerp(fixR[b * (N + 1) + i + 1], f);
      return new T.Vector3(
        mix(restR.x[i], restR.x[i + 1], f) + (u - clamp(u)) * R.w,
        H * (0.5 - v),
        mix(restR.z[i], restR.z[i + 1], f),
      ).add(row(j).lerp(row(j + 1), s - j));
    };
    const A = place(150, 600),
      B = place(1450, 600),
      midZ = 0.5 * (place(500, 600).z + place(1200, 600).z);
    const plane = (X, Y) =>
      new T.Vector3(mix(A.x, B.x, (X - 150) / 1300), mix(A.y, B.y, 0.5) - (Y - 600) * ay * H, midZ);
    // The page section as height and page coordinate, at even steps across it.
    const across = restR.x[N],
      points = Array.from({ length: 33 }, (_, n) => {
        const x = (n / 32) * across;
        let i = 0;
        while (i < N - 1 && restR.x[i + 1] < x) i++;
        const f = clamp((x - restR.x[i]) / (restR.x[i + 1] - restR.x[i]));
        return new T.Vector2(mix(restR.z[i], restR.z[i + 1], f), (i + f) / N);
      });
    const world = zero(tex, {
      place,
      plane,
      wide: smooth(0.5, 1.6, aspect),
      quality,
      sheet: { points, width: across, height: H, level: midZ },
      page: new T.Vector4(...L.art).multiply(new T.Vector4(1600, 1, 1680, 1)),
    });
    return { world, midZ };
  }

  // ---- The book as an object: cover, page block ----
  const rowOf = (sign, j) => {
      const c = curve(sign > 0 ? R : LFT, 1),
        fix = sign > 0 ? fixR : fixL;
      return Array.from({ length: N + 1 }, (_, i) =>
        new T.Vector3(sign * c.x[i], H * (0.5 - j / ROWS), c.z[i]).add(fix[j * (N + 1) + i]),
      );
    },
    edgesOf = (sign) => ({
      side: Array.from({ length: ROWS + 1 }, (_, j) => rowOf(sign, j)[N]),
      foot: rowOf(sign, ROWS).reverse(),
      head: rowOf(sign, 0).reverse(),
    });
  const [frameX, frameY, frameW] = L.plate;
  const binding =
    town &&
    cover(root, {
      layout,
      plate: tex.plate,
      edges: { left: edgesOf(-1), right: edgesOf(1) },
      rect: [...tex.street.info.book, tex.street.info.ch / tex.street.info.k],
      project: {
        origin: basis.clone().setPosition(eye0).invert(),
        frame: new T.Vector4(...L.plate),
        centre: new T.Vector2(G.size[0] / 2, G.size[1] / 2),
        focal,
        ...picture,
      },
      unproject(X, Y, z) {
        const scale = frameW / tex.plate.image.width,
          x = frameX + X * scale - G.size[0] / 2,
          y = frameY + Y * scale - G.size[1] / 2;
        const ray = Rx.clone().multiplyScalar(x).addScaledVector(Uy, -y).addScaledVector(F, -focal);
        return ray.multiplyScalar((z - eye0.z) / ray.z).add(eye0);
      },
    });

  // ---- Choreography ----
  const framed = framing(layout, aspect),
    identity = new T.Quaternion();
  const start = { t: new T.Vector3(vx, vy, 0), q: identity, d: dist, h: vh, sx: 0, sy: 0 };
  const rest = {
    t: aim,
    q: restQ,
    d: dist,
    h: (framed.h / focal) * dist,
    sx: (-2 * (G.size[0] / 2 - framed.x)) / (framed.h * aspect),
    sy: (-2 * (framed.y - G.size[1] / 2)) / framed.h,
  };
  const deep = hall && hall.world.eye.z - hall.midZ;
  const arrive = hall && {
    t: new T.Vector3(hall.world.axis, hall.world.eye.y, hall.midZ),
    q: identity,
    d: deep,
    h: deep * (portrait ? 0.98 : 0.8),
    sx: 0,
    sy: portrait ? 0.12 : 0.2,
  };
  const route = town && stations(tex.street.info, town, rest, aspect);
  const tilt = new T.Quaternion(),
    sway = new T.Euler();
  // frame: what to look at, from where, how much height it fills, lens shift.
  function aimCamera({ t, q, d, h, sx, sy }, { forward = 0, near = 0.004, far = 40 } = {}) {
    const tan = h / d / 2;
    cam.quaternion.copy(q);
    cam.position.set(0, 0, d).applyQuaternion(q).add(t);
    cam.position.z -= forward;
    const e = cam.projectionMatrix.elements;
    e.fill(0);
    e[0] = 1 / (tan * aspect);
    e[5] = 1 / tan;
    e[8] = sx;
    e[9] = sy;
    e[10] = -(far + near) / (far - near);
    e[11] = -1;
    e[14] = (-2 * far * near) / (far - near);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
  }
  function pose(a, b, k, forward = 0, breathe = 0) {
    const f = between(a, b, k);
    aimCamera({ ...f, d: f.d * (1 + breathe), h: f.h * (1 + breathe) }, { forward });
  }

  // The table gives way to the billboard as light does: one fades while the
  // other comes up behind the book, so it is never dark in between.
  function glowTable(on) {
    plate.renderOrder = on ? 0.5 : 0;
    plate.material.depthTest = !on;
    plate.material.blending = on ? T.AdditiveBlending : T.NormalBlending;
  }

  // From the turned page to the billboard and the street.
  let seen = null,
    opened = null;
  const aimed = new T.Raycaster();
  function pullBack(gl, p, t, x, y) {
    const now = (seen = route(p, opened)),
      { frame, table, lit } = now;
    pose3d(1, 1);
    left1.visible = edge.visible = veil.visible = false;
    right2.visible = sheet.visible = true;
    plate.visible = table > 0;
    plate.material.uniforms.dim.value = table;
    plate.material.uniforms.mended.value = 1;
    binding.mesh.visible = p > 0.625;
    binding.set(now.open, table, lit);
    // At dusk, before the lamps, the white page still catches the most light.
    const page = Math.max(table, 0.95 * lit, 0.34 * now.night);
    for (const o of [sheet, right2]) o.material.uniforms.dim.value = page;
    town.root.visible = now.night > 0;
    glowTable(town.root.visible);
    // A held camera is never perfectly still; the pointer leans it a little.
    const hand = smooth(0.7, 0.86, p) * (now.near ? 0.6 : 1);
    sway.set(
      hand * (0.0011 * sin(t * 0.47) + 0.0007 * sin(t * 1.13 + 1) + y * 0.006),
      hand * (0.0016 * sin(t * 0.36 + 2) + 0.0008 * sin(t * 0.91) - x * 0.014),
      hand * 0.0007 * sin(t * 0.29),
    );
    aimCamera({ ...frame, q: tilt.setFromEuler(sway).multiply(frame.q) }, {
      // Street lamps between this first, far camera and the book stay out of it.
      near: now.near ? now.near.near : mix(0.7 * frame.d, 0.05, smooth(0.715, 0.76, p)),
      far: 70,
    });
    if (town.root.visible) {
      town.setLights(now);
      town.enter(now.state, now.passed);
      sheet.visible = right2.visible = !town.visit.inside;
      if (town.visit.inside) binding.mesh.visible = false;
      town.live(t);
      town.draw(gl, cam);
    }
    gl.setRenderTarget(null);
    gl.render(root, cam);
  }

  // While the depth compresses the two paper walls close in, so both are part
  // of the printed composition. The hero itself is never edited.
  function drawHero(gl, hero, t, p, x, y, tier) {
    const k = smooth(0.045, 0.16, p),
      undo = [];
    if (k && aspect >= 1.28) {
      const width = 30 * Math.tan((hero.cam.fov * PI) / 360) * aspect * (1 - 4.62 / 15);
      hero.root.traverse((o) => {
        const shift =
          o.name === "Left reference wall"
            ? crop[0] * 0.86
            : o.name === "Right reference wall"
              ? (crop[2] - 1) * 0.94
              : 0;
        if (!shift) return;
        undo.push([o, o.position.x]);
        o.position.x += shift * k * width;
      });
    }
    hero.render(gl, target, t, 0, x, y, tier);
    for (const [o, at] of undo) o.position.x = at;
  }
  let captured = false;
  function render(gl, hero, p, t, tier, x, y) {
    if (p < 0.002) {
      captured = false;
      hero.render(gl, null, t, 0, x, y, tier);
      return;
    }
    if (town && p > 0.6) return pullBack(gl, p, t, x, y);
    const { width, height } = gl.domElement;
    if (target.width !== width || target.height !== height) {
      target.samples = tier < 2 ? 2 : 0;
      target.setSize(width, height);
      captured = false;
    }
    if (p < 0.6 && (!captured || p < 0.2)) {
      drawHero(gl, hero, t, p, x, y, tier);
      captured = p >= 0.2;
    }
    const gone = smooth(0.008, 0.13, p),
      turn = smooth(0.37, 0.6, p),
      rise = smooth(0.655, 0.83, p),
      enter = smooth(0.76, 1, p),
      inBook = p < 0.955;
    if (town) town.root.visible = binding.mesh.visible = false;
    glowTable(false);
    pose3d(smooth(0.12, 0.29, p), turn);
    veil.visible = gone < 1;
    veil.material.uniforms.gone.value = gone;
    sheet.material.uniforms.print.value = smooth(0.06, 0.24, p);
    right2.material.uniforms.hole.value = rise > 0 ? 1 : 0;
    hall?.world.update(rise, enter);
    const out = 1 - 0.72 * smooth(0.5, 1, rise);
    plate.material.uniforms.mended.value = town ? smooth(0.9, 1, turn) : 0;
    plate.material.uniforms.dim.value = out;
    for (const o of [left1, sheet, right2]) {
      o.material.uniforms.bent.value = smooth(0.1, 0.28, p);
      o.material.uniforms.dim.value = mix(1, out, 0.55);
    }
    plate.visible = sheet.visible = inBook;
    edge.visible = inBook && turn > 0 && turn < 1;
    left1.visible = inBook && turn < 1;
    right2.visible = inBook && turn > 0;
    if (p < 0.4) pose(start, rest, smooth(0.002, 0.3, p));
    else
      pose(
        rest,
        hall ? arrive : rest,
        hall ? smooth(0.645, 0.855, p) : 0,
        hall ? (hall.world.eye.z - hall.world.stop) * enter * enter : 0,
        0.035 * sin(PI * turn),
      );
    gl.setRenderTarget(null);
    gl.render(root, cam);
  }
  return {
    render,
    layout,
    // How far the scroll goes, in lengths of the first opening.
    span: town ? SPAN : 1,
    // Beyond the page turn the street has a life of its own.
    alive: (p) => !!town && p > 0.68,
    // The billboard opened by hand, or null; and which one is under a point.
    open(now) {
      opened = now;
    },
    get within() {
      return !!seen && seen.state?.u > 0;
    },
    pick(x, y) {
      if (!town || !seen || seen.state?.u > 0) return -1;
      cam.updateMatrixWorld();
      aimed.setFromCamera(new T.Vector2((2 * x) / view.w - 1, 1 - (2 * y) / view.h), cam);
      return town.pick(aimed.ray);
    },
    get town() {
      return town;
    },
    // Upload and compile everything before it is needed, a little on each
    // frame, so the hero in front of it keeps moving. Every step leaves the
    // canvas to be drawn again.
    *prepare(gl, hero, tier) {
      const textures = new Set();
      root.traverse((o) => {
        for (const m of [o.material ?? []].flat())
          for (const { value } of Object.values(m.uniforms ?? {}))
            if (value?.isTexture && !value.isRenderTargetTexture && value.image) textures.add(value);
      });
      for (const t of textures) {
        gl.initTexture(t);
        yield;
      }
      // Reflections and prints are drawn into targets, which need programs of their own.
      for (const [scene, camera] of [[root, cam], [hero.root, hero.cam]])
        for (const into of [null, target]) {
          gl.setRenderTarget(into);
          gl.compile(scene, camera);
          yield;
        }
      gl.setRenderTarget(null);
      const patience = performance.now() + 4000;
      while (performance.now() < patience && !gl.info.programs.every((program) => program.isReady())) yield;
      for (const p of town ? [0.1, 0.5, 0.7, 1, STOPS.gym, STOPS.farm, STOPS.solarium, STOPS.interior] : [0.1, 0.5, 0.82, 1]) {
        render(gl, hero, p, 0, tier, 0, 0);
        captured = false;
        yield;
      }
    },
    dispose() {
      town?.dispose();
      disposeTree(root);
      target.dispose();
    },
  };
}
