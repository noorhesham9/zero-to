import * as T from "three";
import { mesh, shade, ink, surface, smooth, mix, PI, sin, cos } from "./core";

// The printed ZERO artwork, opened into depth. Every layer stores the point
// where its artwork sits on the page (flat) and the ray from the artwork's own
// eye through that point. At rise 0 the world is exactly the printed page; as
// it grows each layer travels along its rays, so nothing jumps or swaps.
const W = 1600,
  H = 1680,
  BASE = 1146, // the line the letters stand on, in artwork pixels
  LEAN = 0.2; // the print is slanted; the architecture stands upright
const HOLE = [
  [1080, 980],
  [1090, 900],
  [1120, 810],
  [1165, 730],
  [1215, 685],
  [1260, 670],
  [1310, 682],
  [1350, 715],
  [1375, 765],
  [1383, 840],
  [1370, 920],
  [1340, 1000],
  [1300, 1070],
  [1250, 1115],
  [1226, 1134],
  [1132, 1134],
  [1105, 1105],
  [1085, 1050],
];
const SEAM = 1164; // the first row of floor in the cut artwork
const SHEET = 33;
const upright = (x, y) => x + LEAN * (y - BASE);

const layerVertex = `attribute vec3 ray;attribute vec2 art;attribute float depth;
uniform vec3 eye;uniform float rise,slice;varying vec2 v;varying vec3 P,N;
void main(){v=art;N=vec3(0.,0.,1.);vec3 solid=eye+ray*(depth+slice);
vec4 p=modelMatrix*vec4(mix(position,solid,rise),1.);P=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
// The page is the window: whatever lies behind the paper is only seen through
// the printed picture, found where the line of sight meets the curved page.
const layerPaint = `uniform sampler2D map,shape;uniform float tone,fade,slice,lamina,rise,bend,top,free,glow,axis,span,foot;uniform vec3 run;
uniform vec2 sheet[${SHEET}];uniform vec4 page;uniform vec3 ext;
vec2 surfaceAt(float x){float t=clamp(x/ext.x,0.,1.)*${SHEET - 1}.;int i=int(min(floor(t),${SHEET - 2}.));return mix(sheet[i],sheet[i+1],t-float(i));}
void main(){
 vec3 d=P-cameraPosition;vec2 s=surfaceAt(P.x);vec3 hit=P;float seen=1.;
 if(cameraPosition.z>ext.z){
  for(int i=0;i<4;i++){hit=cameraPosition+d*(s.x-cameraPosition.z)/d.z;s=surfaceAt(hit.x);}
  if(free<.5||P.z<s.x+.0005){
   vec2 a=vec2((s.y-page.y)/page.x,(.5-hit.y/ext.y-page.w)/page.z);
   a.y=(a.y*1680.+200.)/1880.; // the mask starts 200 pixels above the artwork
   float m=texture2D(shape,vec2(a.x,1.-a.y)).r,soft=max(.02,fwidth(m)*.8);
   seen=smoothstep(.5-soft,.5+soft,m);
   if(hit.x<0.||hit.x>ext.x||a.y<0.||a.y>1.||seen<.01)discard;
  }
 }
 vec2 q=v*vec2(1600.,1680.);
 // Past the edge of the picture, drapes and floor mirror; arches run on along
 // their own curve.
 if(bend>.5||run.x<.5){q.x=1520.-abs(1520.-abs(q.x-4.)-4.);}
 else{
  float o=max(0.,q.x-1518.),l=max(0.,4.-q.x),u=max(0.,58.-q.y);
  q.x=clamp(q.x,4.,1518.);q.y-=run.y*o+.00045*o*o;q.y-=.3*l;
  if(run.z>0.){if(u>125.)discard;q.x-=500.-sqrt(250000.-2000.*u);q.y=max(q.y,58.);}
 }
 if(bend>1.5)q.y=top+(top-q.y)*.9;
 else if(bend>.5){q.y=66.+abs(q.y-66.);q.y+=76.*rise*smoothstep(700.,1085.,q.y);}
 else if(run.x<.5)q.y+=18.*rise*(1.-smoothstep(1146.,1260.,q.y));
 vec4 c=texture2D(map,vec2(q.x/1600.,1.-q.y/1680.));
 // The glow painted at the visitor's feet belongs to the print only.
 if(foot>.5)c.a*=1.-smoothstep(1085.,1125.,v.y*1680.)*smoothstep(.0,.3,rise);
 // The line of light inside runs out over the threshold as the hall opens.
 if(glow>0.&&run.x<.5){
  float x=(P.x-axis)/span;float ripple=.72+.28*noise(vec2(x*46.,P.z*60.));
  vec3 lit=vec3(.016,.024,.058)+(vec3(.08,.34,1.)*(bell(x,.12)*1.25+bell(x,.3)*.34)+vec3(.75,.9,1.)*bell(x,.014)*.95)*ripple;
  c.rgb=mix(c.rgb,lit,glow*(1.-smoothstep(.14,.42,abs(x))));
 }
 // Cut sheets behind the face: the same silhouette, alternately lit.
 float l=lamina>.5?mix(.5,.74,mod(lamina,2.)):1.;
 c.rgb=mix(c.rgb*l,vec3(.83,.6,.38)*l,lamina>.5?.32:0.)*tone;
 gl_FragColor=vec4(c.rgb,smoothstep(.35,.65,c.a)*fade*seen);
 if(gl_FragColor.a<.004)discard;}`;

export function zero(tex, { place, plane, wide, quality, sheet, page }) {
  const root = new T.Group();
  root.name = "ZERO architecture";
  const at = plane;
  const eye = at(upright(1216, 1010), 1010);
  const spanX = at(W, 0).x - at(0, 0).x,
    spanY = at(0, H).y - at(0, 0).y;
  eye.z += spanX * 1.32;
  const solid = (x, y, k) => at(upright(x, y), y).sub(eye).multiplyScalar(k).add(eye);

  const layers = [];
  function layer(name, { x0 = 0, x1 = W, y0 = 0, y1 = H, depth, order, slices = 1, gap = 0, bend = 0, map = name, free = false, run = [1, 0, 0] }) {
    const geo = new T.PlaneGeometry(1, 1, 36, 34),
      n = geo.attributes.position.count;
    const ray = new Float32Array(n * 3),
      art = new Float32Array(n * 2),
      dep = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = mix(x0, x1, geo.attributes.uv.getX(i)),
        y = mix(y0, y1, 1 - geo.attributes.uv.getY(i));
      const s = place(x, y),
        r = at(upright(x, y), y).sub(eye);
      geo.attributes.position.setXYZ(i, s.x, s.y, s.z);
      ray.set([r.x, r.y, r.z], 3 * i);
      art.set([x / W, y / H], 2 * i);
      dep[i] = depth(x, y);
    }
    geo.setAttribute("ray", new T.BufferAttribute(ray, 3));
    geo.setAttribute("art", new T.BufferAttribute(art, 2));
    geo.setAttribute("depth", new T.BufferAttribute(dep, 1));
    const group = [];
    for (let i = slices - 1; i >= 0; i--) {
      const m = shade(
        layerPaint,
        {
          map: tex[map],
          shape: tex.mask,
          sheet: sheet.points,
          ext: new T.Vector3(sheet.width, sheet.height, sheet.level),
          page,
          eye,
          rise: 0,
          slice: i * gap,
          lamina: i,
          tone: 1,
          fade: 1,
          bend,
          glow: 0,
          foot: name === "hole" ? 1 : 0,
          axis: 0,
          span: 1,
          top: SEAM,
          free: free ? 1 : 0,
          run: new T.Vector3(...run),
        },
        { transparent: true, depthWrite: false, depthTest: free },
      );
      m.vertexShader = layerVertex;
      const o = mesh(root, geo, m);
      o.frustumCulled = false;
      o.renderOrder = order + (slices - i) * 0.01;
      group.push(m);
    }
    layers.push(group);
    return group;
  }
  // The floor runs from the page edge to the foot of the letters and on, in
  // true perspective, to the curtain far behind them.
  const horizon = 1010,
    far = 1.95,
    foot = horizon + (1.03 * (BASE - horizon)) / far;
  const floorDepth = (y) =>
    y < BASE ? (1.03 * (BASE - horizon)) / (y - horizon) : mix(1.03, 0.98, smooth(BASE, 1390, y));
  // Lower tiers use fewer, thicker sheets; every silhouette stays.
  const k = quality > 1 ? 0.5 : 1;
  const stack = (slices, gap) => ({ slices: Math.ceil(slices * k), gap: gap / k });
  layer("wall", { x0: -700, x1: 2300, y0: -600, y1: foot + 1, depth: () => far, order: 10, bend: 1, map: "set" });
  const beyond = layer("beyond", {
    x0: -700,
    x1: 2300,
    y0: foot,
    y1: BASE,
    depth: (x, y) => floorDepth(y),
    order: 10.2,
    bend: 2,
    map: "set",
  });
  layer("floor", {
    x0: -300,
    x1: 1900,
    y0: BASE,
    y1: 1400,
    depth: (x, y) => floorDepth(y),
    order: 10.4,
    map: "set",
    run: [0, 0, 0],
  });
  layer("a1", {
    x0: -400,
    x1: 720,
    y0: 180,
    y1: 640,
    depth: (x) => mix(1.3, 1.62, smooth(0, 640, x)),
    order: 11,
    ...stack(6, 0.018),
  });
  layer("a2", {
    x0: 300,
    x1: 1980,
    y0: -160,
    y1: 700,
    depth: (x, y) => mix(1.5, 1.14, smooth(380, 1500, x)) + 0.05 * smooth(300, 0, y),
    order: 12,
    run: [1, 0.14, 1],
    ...stack(8, 0.018),
  });
  layer("a3", {
    x0: 900,
    x1: 1900,
    y0: 300,
    y1: 720,
    depth: (x) => mix(1.3, 1.17, smooth(950, 1500, x)),
    order: 13,
    run: [1, 0.2, 0],
    ...stack(6, 0.016),
  });
  const hole = layer("hole", { x0: 1040, x1: 1420, y0: 640, y1: 1160, depth: () => 1.2, order: 14 });
  layer("zer", {
    x0: 2,
    x1: 1040,
    y0: 560,
    y1: 1170,
    depth: (x) => mix(0.985, 1.0, smooth(0, 1000, x)),
    order: 16,
    free: true,
    ...stack(9, 0.011),
  });
  layer("o", { x0: 880, x1: 1540, y0: 510, y1: 1180, depth: () => 0.975, order: 17, free: true, ...stack(12, 0.012) });

  // Through the O: a real interior built around the artwork's own axis.
  const front = solid(1232, 900, 1.0),
    back = solid(1232, 900, 1.2);
  const floorY = solid(1216, BASE, 1.03).y;
  const unit = solid(1383, 900, 1.1).x - solid(1232, 900, 1.1).x;
  const hall = new T.Group();
  root.add(hall);
  const gateCode = `uniform sampler2D mask;uniform vec3 eye,org;uniform float gateZ,spanX,spanY,fade;
// Until the camera has passed the O, the interior is only visible through it.
void gate(){
 if(cameraPosition.z>gateZ&&P.z<gateZ){
  vec3 d=P-cameraPosition;vec3 h=cameraPosition+d*(gateZ-cameraPosition.z)/d.z;
  vec3 w=eye+(h-eye)*(org.z-eye.z)/(gateZ-eye.z);
  vec2 a=vec2((w.x-org.x)/spanX,(w.y-org.y)/spanY);
  a.x-=${LEAN}*(a.y*${H}.-${BASE}.)/${W}.;
  if(texture2D(mask,vec2(a.x,1.-a.y)).a<.5)discard;
 }}
`;
  const gated = [];
  const inside = (body, values = {}) => {
    const m = shade(
      gateCode + body,
      { mask: tex.hole, eye, gateZ: front.z, org: at(0, 0), spanX, spanY, fade: 0, ...values },
      { transparent: true },
    );
    gated.push(m);
    return m;
  };
  const add = (geo, mat, order) => (mesh(hall, geo, mat).renderOrder = order);
  // The first opening is the O itself, extruded.
  const rim = new T.CatmullRomCurve3(
    HOLE.map(([x, y]) => new T.Vector3(upright(x, y), y, 0)),
    true,
  ).getPoints(160);
  add(
    surface(160, 1, (u, v) => {
      const p = rim[Math.round(u * 160) % 160];
      return at(p.x, p.y).sub(eye).multiplyScalar(mix(0.99, 1.3, v)).add(eye).toArray();
    }),
    inside(
      `uniform float floorY,unit;void main(){gate();if(P.y<floorY+.002||(v.x>.765&&v.x<.845))discard;
 float s=v.y*300.,line=mix(.5+.5*sin(s),.5,smoothstep(.6,2.4,fwidth(s)));
 line*=.82+.36*noise(vec2(floor(s/6.2832)*5.1,v.x*30.));
 float low=1.-smoothstep(-.1,1.,(P.y-floorY)/(unit*2.2));
 vec3 c=mix(vec3(.80,.66,.52),vec3(.50,.46,.50),v.y)*(.20+.40*pow(1.-v.y,1.6))*(.6+.4*line);
 c+=vec3(1.,.52,.2)*low*.34*(.5+.5*line)+vec3(.04,.18,.72)*v.y*v.y*.42;
 gl_FragColor=vec4(c,fade);}`,
      { floorY, unit },
    ),
    15.2,
  );

  const path = (s, a, h) => {
    // legs, then an elliptical crown
    const leg = 0.2,
      t = s < leg ? 0 : s > 1 - leg ? 1 : (s - leg) / (1 - 2 * leg);
    const y = s < leg ? (s / leg) * 0.42 : s > 1 - leg ? ((1 - s) / leg) * 0.42 : 0.42 + 0.58 * sin(PI * t);
    return [-cos(PI * t) * a, y * h];
  };
  const face = `uniform float far;
 void main(){gate();
 float h=v.x<.5?v.x*2.:2.-v.x*2.;
 float sheets=v.y*13.;float line=abs(fract(sheets)-.5)*2.;
 float lit=noise(vec2(floor(sheets)*7.3,3.));
 float warm=pow(1.-h,2.2),crown=smoothstep(.25,1.,h);
 vec3 ivory=mix(vec3(.80,.60,.42),vec3(.86,.78,.70),crown)*(.66-.34*v.y)*(.82+.18*lit)*(.5+.5*smoothstep(0.,.5,line));
 ivory*=.96+.08*noise(vec2(v.x*900.,v.y*40.));
 vec3 c=ivory*mix(1.,.28,pow(far,.6))*(.8+.5*warm+.34*crown);
 c+=vec3(1.,.46,.13)*warm*(.26-.1*far)*(.4+.6*line)*(1.-.5*v.y);
 c+=vec3(.03,.16,.72)*(.02+.42*far)*(1.-.5*v.y);
 c+=vec3(1.,.66,.32)*bell(v.y-.01,.012)*(.8-.35*far)*(.3+.7*warm);
 c+=vec3(.2,.5,1.)*bell(v.y-.01,.02)*crown*(.15+.5*far);
 c+=(hash(gl_FragCoord.xy)-.5)*.02;
 gl_FragColor=vec4(c,fade);}`;
  const reveal = `uniform float far;
 void main(){gate();
 float h=v.x<.5?v.x*2.:2.-v.x*2.;
 float line=.5+.5*sin(v.y*62.);
 vec3 c=vec3(.42,.33,.27)*(.34-.2*far)*(.6+.4*line);
 c+=vec3(1.,.44,.12)*pow(1.-h,3.2)*(.5-.25*far)*(.6+.4*line);
 c+=vec3(.04,.22,.95)*(.04+.5*v.y*v.y)*(.35+.65*far)*smoothstep(0.,.35,h);
 gl_FragColor=vec4(c,fade);}`;
  const COUNT = 9,
    step = unit * 2.5,
    grow = mix(1.45, 2.7, wide),
    tall = mix(1.75, 1.95, wide),
    z0 = back.z - unit * 0.9,
    cx = front.x;
  for (let i = COUNT - 1; i >= 0; i--) {
    const open = smooth(-0.6, 2.6, i),
      a = unit * mix(1.16, grow, open),
      h = unit * 3.2 * mix(1.06, tall, open),
      f = unit * mix(0.2, 0.62, open),
      z = z0 - i * step,
      far = i / (COUNT - 1),
      order = 15 + (COUNT - i) * 0.01;
    add(
      surface(96, 1, (u, v) => {
        const p = path(u, a, h),
          q = path(u, a + f, h + f);
        return [cx + mix(p[0], q[0], v), floorY + mix(p[1], q[1], v), z];
      }),
      inside(face, { far }),
      order,
    );
    add(
      surface(96, 1, (u, v) => {
        const p = path(u, a, h);
        return [cx + p[0], floorY + p[1], z - v * unit * 0.75];
      }),
      inside(reveal, { far }),
      order,
    );
  }
  const endZ = z0 - COUNT * step,
    bigA = unit * (grow + 0.62),
    bigH = unit * 3.2 * tall + unit * 0.6;
  for (const group of layers)
    for (const m of group) {
      m.uniforms.axis.value = cx;
      m.uniforms.span.value = bigA;
    }
  // Curtain walls between the arches, and the cobalt light at the far end.
  add(
    surface(96, 60, (u, v) => {
      const p = path(u, bigA, bigH);
      return [cx + p[0], floorY + p[1], mix(z0 + unit * 0.2, endZ, v)];
    }),
    inside(`void main(){gate();
 float h=v.x<.5?v.x*2.:2.-v.x*2.;float s=v.y*210.;
 float fold=pow(.5+.5*sin(s+1.7*sin(s*.31)),2.);
 float ray=pow(noise(vec2(floor(s*.5)*3.1,.5)),7.);
 vec3 c=vec3(.006,.012,.04)+vec3(.02,.045,.14)*fold;
 c+=vec3(.06,.3,1.)*ray*2.1*smoothstep(.0,.5,h)+vec3(1.,.45,.12)*pow(1.-h,5.)*(.12+.75*fold);
 c+=vec3(.03,.14,.6)*v.y*.55;
 gl_FragColor=vec4(c,fade);}`),
    14.8,
  );
  add(
    surface(1, 1, (u, v) => [cx + (u - 0.5) * 3 * bigA, floorY + v * bigH * 1.1, endZ]),
    inside(`void main(){gate();
 float line=bell(v.x-.5,.0016)*smoothstep(.02,.1,v.y)*(1.-smoothstep(.55,.78,v.y));
 float s=v.x*170.;float fold=.5+.5*sin(s+2.*sin(s*.23));
 float core=bell(v.x-.5,.055);
 vec3 c=vec3(.01,.05,.24)+vec3(.03,.19,.86)*core*(.75+.55*fold)+vec3(.02,.1,.42)*fold*bell(v.x-.5,.2);
 c+=vec3(.25,.6,1.)*bell(v.x-.5,.012)*(1.-smoothstep(.3,.8,v.y))*1.1+vec3(.85,.95,1.)*line*2.;
 c+=vec3(.3,.6,1.)*bell(v.y,.06)*core*1.2;
 gl_FragColor=vec4(c,fade);}`),
    14.7,
  );
  add(
    surface(2, 80, (u, v) => [cx + (u - 0.5) * 2 * bigA, floorY, mix(front.z, endZ, v)]),
    inside(
      `uniform float z0,step0;
 void main(){gate();
 float x=(v.x-.5)*2.,ax=abs(x),z=v.y;
 float row=(z0-P.z)/step0;
 vec3 c=vec3(.016,.024,.058);
 vec2 tile=vec2(x*5.,row*2.);vec2 g=abs(fract(tile)-.5);vec2 w=fwidth(tile)*1.1+.006;
 float grout=1.-min(smoothstep(0.,w.x,.5-g.x),smoothstep(0.,w.y,.5-g.y));
 c+=.02*noise(P.xz*260.)+.024*noise(vec2(x*90.,row*3.));
 float ripple=.72+.28*noise(vec2(x*46.,row*13.));
 c+=vec3(.08,.34,1.)*(bell(x,.07+.06*(1.-z))*1.25+bell(x,.3)*.34)*ripple;
 c+=vec3(.75,.9,1.)*bell(x,.014)*.95*ripple;
 float post=fract(row+.5)-.5;
 c+=vec3(1.,.5,.17)*bell(ax-.82,.12)*(.25+.95*bell(post,.22))*ripple*(1.-.5*z);
 c+=vec3(1.,.62,.3)*grout*(.05+.22*bell(ax-.75,.25))+vec3(.1,.3,.9)*grout*.16;
 gl_FragColor=vec4(c,fade);}`,
      { z0, step0: step },
    ),
    14.9,
  );

  // The visitor, first exactly where the artwork puts them, then walking in.
  const person = ink(256, 512, (g, w, h) => {
    const side = [
      [0, 8],
      [13, 11],
      [18, 26],
      [17, 44],
      [10, 58],
      [11, 68],
      [34, 80],
      [42, 96],
      [46, 140],
      [49, 190],
      [47, 236],
      [42, 252],
      [38, 236],
      [38, 190],
      [34, 140],
      [33, 220],
      [36, 270],
      [34, 350],
      [30, 420],
      [31, 478],
      [39, 492],
      [38, 500],
      [14, 500],
      [13, 440],
      [10, 360],
      [3, 280],
    ];
    g.fillStyle = "#01030b";
    g.translate(w / 2, 0);
    g.beginPath();
    side.forEach(([x, y]) => g.lineTo(x * 1.12, (y / 512) * h));
    // one foot ahead of the other: caught mid step
    side
      .slice()
      .reverse()
      .forEach(([x, y]) => g.lineTo(-x * 1.12 + (y > 280 ? (y - 280) * 0.05 : 0), ((y > 400 ? y - (y - 400) * 0.1 : y) / 512) * h));
    g.lineJoin = "round";
    g.lineWidth = 5;
    g.strokeStyle = "#01030b";
    g.fill();
    g.stroke();
  });
  person.colorSpace = T.NoColorSpace;
  const figW = (spanX / W) * 100 * 1.02,
    figH = (-spanY / H) * 200 * 1.02;
  const walker = new T.Group();
  root.add(walker);
  const body = (mirror) =>
    shade(
      `uniform sampler2D map;uniform float fade,mirror;void main(){
 float a=texture2D(map,v).a;vec3 c=vec3(.003,.008,.03)+vec3(.05,.2,.7)*.16*(1.-v.y);
 gl_FragColor=vec4(c,a*fade*(mirror>.5?.55*(1.-smoothstep(.1,.85,v.y)):1.));}`,
      { map: person, fade: 0, mirror },
      { transparent: true, depthWrite: false },
    );
  const up = mesh(walker, new T.PlaneGeometry(figW, figH), body(0), 0, figH / 2, 0),
    down = mesh(walker, new T.PlaneGeometry(figW, figH), body(1), 0, -figH / 2, 0);
  down.scale.y = -1;
  up.renderOrder = 19;
  down.renderOrder = 18.9;
  const printed = place(1180, 1207),
    feet = solid(1180, 1200, floorDepth(1200)),
    goal = z0 - step * 4.6;

  return {
    root,
    eye,
    axis: cx,
    floorY,
    unit,
    stop: z0 - step * 1.15, // the last camera position of this phase
    update(rise, enter) {
      root.visible = rise > 0;
      const open = smooth(0.8, 0.99, rise);
      for (const group of layers)
        for (const m of group) {
          m.uniforms.rise.value = rise;
          m.uniforms.glow.value = open;
          m.uniforms.fade.value = group === hole ? 1 - open : group === beyond ? smooth(0.02, 0.5, rise) : 1;
        }
      for (const m of gated) m.uniforms.fade.value = open;
      hall.visible = open > 0;
      const walk = smooth(0.05, 0.95, enter);
      walker.position.lerpVectors(printed, feet, rise);
      walker.position.set(
        mix(walker.position.x, cx, walk),
        mix(walker.position.y, floorY, smooth(0, 0.2, walk)),
        mix(walker.position.z, goal, walk),
      );
      walker.scale.setScalar(mix(1, 1.15, walk));
      up.material.uniforms.fade.value = down.material.uniforms.fade.value = 1;
    },
  };
}
