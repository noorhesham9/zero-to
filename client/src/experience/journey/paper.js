import * as T from "three";
import { ink, mesh, surface, shade, mix, smooth, sin, view, PI } from "./core";

// Monotone cubic interpolation. At a change in curvature the shared
// tangent flattens, so neither silhouette can overshoot its control cage.
function profile(points) {
  const d = points.slice(1).map(([y, x], i) => (x - points[i][1]) / (y - points[i][0]));
  const m = points.map((_, i) =>
    i === 0 ? d[0] : i === d.length ? d.at(-1) : d[i] * d[i - 1] <= 0 ? 0 : (2 * d[i] * d[i - 1]) / (d[i] + d[i - 1]),
  );
  return (y) => {
    let i = 0;
    while (i < d.length - 1 && points[i + 1][0] < y) i++;
    const [a, x] = points[i],
      [b, z] = points[i + 1],
      t = Math.max(0, Math.min(1, (y - a) / (b - a)));
    return mix(x, z, t * t * (3 - 2 * t)) + (b - a) * t * (1 - t) * ((1 - t) * m[i] - t * m[i + 1]);
  };
}
function lettering(left, tilt = 1) {
  const t = ink(768, 1536, (g, w, h) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, w, h);
    function line(s, x, y, width, cap, k, font = "bold 100px Arial") {
      g.font = font;
      const a = g.measureText(s);
      g.save();
      g.translate(x * w, y * h);
      g.transform(1, k * tilt, left ? -0.044 : 0.019, 1, 0, 0);
      g.scale((width * w) / a.width, (cap * h) / a.actualBoundingBoxAscent);
      g.fillStyle = "#071942";
      g.fillText(s, 0, 0);
      g.restore();
    }
    if (left) {
      g.letterSpacing = "9px";
      line("ZERO-TO", 0.063, 0.097, 0.627, 0.072, 0.263);
      g.letterSpacing = "0px";
      ["THE", "CREATIVE", "DIMENSION"].forEach((s, i) =>
        line(s, 0.05 - 0.016 * i, 0.355 + i * 0.23, [0.39, 0.827, 0.968][i], 0.186, 0.255 - i * 0.062, "100px Anton"),
      );
    } else {
      ["BRAND", "CAMPAIGNS", "CONTENT", "PRODUCTION", "DIGITAL"].forEach((s, i) =>
        line(s, 0.015 + 0.009 * i, 0.176 + 0.177 * i, [0.568, 0.934, 0.713, 0.93, 0.594][i], 0.084, -0.308 + 0.038 * i),
      );
    }
    g.translate(0.028 * w, 0.94 * h);
    g.rotate(left ? 0.137 : -0.144);
    g.fillStyle = "#ff741a";
    g.fillRect(0, 0, w * 0.31, h * 0.019);
  });
  return t;
}
const stock = `uniform sampler2D lettering;
uniform float side,bend;
varying vec2 printUV;
void main(){
 float x=v.x,y=1.-v.y;
 vec2 uv=printUV;
 vec3 ink=pow(texture2D(lettering,vec2(uv.x,1.-uv.y)).rgb,vec3(.4545));
 if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)ink=vec3(1.);
 float crossLight=bell(uv.x-.52,.54);
 vec3 paper=mix(vec3(.625,.574,.637),vec3(.986,.852,.771),smoothstep(.26,.86,y));
 paper+=vec3(.137,.117,.099)*crossLight;
 if(side<0.){
 float seam=y-bend-.061*x*x+.018*sin(3.14159*x);
 float bow=smoothstep(-.008,.105,seam);
 vec3 pearl=mix(vec3(.035,.044,.096),vec3(.976,.859,.836),smoothstep(.23,1.,x+y*.65));
 pearl*=.22+.78*smoothstep(.148,.56,y);
 pearl+=vec3(.25,.171,.11)*bell(seam,.028);
 paper=mix(pearl,paper,smoothstep(-.011,.011,seam));
 paper*=1.-.66*smoothstep(-.012,.013,seam)*exp(-max(0.,seam)*19.)-.51*(1.-smoothstep(.18,.46,x))*bow;
 paper+=vec3(.084,.079,.099)*bell(seam,.0025);
 paper+=vec3(.083,.116,.206)*bell(y-.994,.045);
 }else{
 paper-=vec3(.282,.219,.2)*bell(y,.161)+.36*smoothstep(.52,.983,x);
 paper+=vec3(.193,.09,.037)*bell(y,.039);
 }
 float edge=side<0.?1.-x:x;
 paper+=.14*bell(edge,.008);
 if(side>0.){float px=fwidth(x);paper=mix(paper,vec3(.62,.5,.44),(1.-smoothstep(.0,1.5*px,x))*.7);}
 vec2 p=uv*vec2(57.,83.);
 float tooth=noise(p*.36)+.19*noise(p*.92);
 float relief=noise(p*.36+.071)+.19*noise(p*.92+.162);
 paper+=.091*(smoothstep(.54,.63,tooth)-smoothstep(.54,.63,relief))+.044*(noise(p*2.2)-.5)+.026*(hash(gl_FragCoord.xy)-.5);
 paper*=.96+.04*abs(normalize(N).z);
 gl_FragColor=vec4(paper*ink,1.);
}`;

// Right edge of the HUD rail as a screen fraction: measured from the page
// when the HUD is there, otherwise from the same CSS rule (wide layouts).
function railEdge() {
  const w = view.w;
  // Computed width, not the on-screen box, so an entrance transform on the
  // HUD cannot move the wall. The header is inset 10px from the edge.
  const aside = document.querySelector(".journey-hud aside");
  const width = aside ? parseFloat(getComputedStyle(aside).width) : NaN;
  // On small screens the rail lies down as a bar across the top.
  if (width > 0.3 * w) return 10 / w;
  return (10 + (width > 0 ? width : Math.min(94, Math.max(60, 0.0545 * w)))) / w;
}
// Wide layouts: the left wall is the owner's own reference image (made with
// ChatGPT), cut out along the paper's free edge and shown as one flat layer
// with its lighting and texture exactly as drawn. The registered mark after
// ZERO-TO is painted out until its registration is confirmed. The layer
// starts where the HUD rail ends, as in the reference, keeps the image's
// proportions at every size, and stands on the deck. Under the rail the
// first column is stretched to the screen edge.
const WALL = { w: 225, h: 633 }; // source pixels in the 1670x941 reference
function refWall(root, point, deckY, media) {
  const rail = railEdge();
  const aspect = view.w / view.h;
  const bottom = deckY + 0.015;
  const width = (bottom * WALL.w) / WALL.h / aspect;
  const map = media.refs["left-wall"];
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
  map.anisotropy = 4;
  const geo = surface(1, 1, (u, v) => point(u * (rail + width), (1 - v) * bottom, 4.62));
  const sheet = mesh(
    root,
    geo,
    shade(
      `uniform sampler2D map;uniform float cut;void main(){
vec4 c=texture2D(map,vec2((v.x-cut)/(1.-cut),v.y));
gl_FragColor=vec4(pow(c.rgb,vec3(.45455)),c.a);}`,
      { map, cut: rail / (rail + width) },
      { transparent: true, depthWrite: true },
    ),
  );
  sheet.name = "Left reference wall";
  return sheet;
}
// Other layers cut from the same reference (see LEFT-WALL-SPEC.md for the
// record). Each keeps the image's proportions: heights map one to one to
// screen fractions and widths scale about the centre (the right wall
// about the screen's right edge, so it is never cut off), so at the
// reference's 16:9 they land exactly where they were drawn. Where a layer
// is extended to a screen edge, its edge is stretched or mirrored.
const REF_ASPECT = 1670 / 941;
export function refLayer(
  root,
  point,
  map,
  [x0, y0, x1, y1],
  z,
  name,
  {
    extend = [0, 0, 0, 0],
    anchor = 0.5,
    mirror = false,
    sway = false,
    solid = false,
    fade = null,
    ref = REF_ASPECT,
  } = {},
) {
  const aspect = view.w / view.h;
  const s = ref / aspect;
  const X = (x) => anchor + (x - anchor) * s;
  const sx0 = extend[0] ? Math.min(0, X(x0)) : X(x0),
    sx1 = extend[2] ? Math.max(1, X(x1)) : X(x1),
    sy0 = extend[1] ? Math.min(0, y0) : y0,
    sy1 = extend[3] ? Math.max(1, y1) : y1;
  // The floor is mirrored past its extended edges, which reads as more of
  // the same floor instead of a smear of the edge column. Other layers
  // stretch their edge column (mirroring would reverse the lettering).
  map.wrapS = map.wrapT = mirror ? T.MirroredRepeatWrapping : T.ClampToEdgeWrapping;
  map.anisotropy = 4;
  const layer = mesh(
    root,
    surface(1, 1, (u, v) => point(mix(sx0, sx1, u), mix(sy0, sy1, 1 - v), z)),
    shade(
      `uniform sampler2D map;uniform vec4 box,img;uniform float time,sway,solid,ar;uniform vec2 fade;void main(){
vec2 p=vec2(mix(box.x,box.z,v.x),mix(box.y,box.w,1.-v.y));
vec2 f=vec2((p.x-img.x)/(img.z-img.x),(p.y-img.y)/(img.w-img.y));
// The glass rings drift left and right and tilt a little about their
// centre, as the 3D collars did (a rigid move, so the light keeps its shape).
float ang=sway*.02*sin(.25*time+1.);
vec2 q=(f-.5)*vec2(ar,1.);
q=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*q;
f=q/vec2(ar,1.)+.5;
f.x-=sway*(.017*sin(.43*time)+.006*sin(.21*time));
// A faded floor keeps one thing: the lit roof the left wall stands on runs
// on to the screen edge, its light easing out instead of repeating.
float k=.1,past=max(0.,k-f.x);
float along=fade.y>0.&&f.x<k?k-(k-fade.x)*(1.-exp(-past/(k-fade.x))):f.x;
vec4 c=texture2D(map,vec2(along,1.-f.y));
if(fade.y>0.){
vec4 body=texture2D(map,vec2(f.x,1.-f.y));
float roof=smoothstep(.066,.078,f.y)*(1.-smoothstep(.152,.16,f.y));
// The glass pavilion ends at its own post, a clean corner with a thin rim of
// light; the wet floor in front of it still fades.
float post=mix(.0362,.0299,(f.y-.162)/.245),step1=fwidth(f.x);
float hall=smoothstep(.15,.158,f.y)*(1.-smoothstep(.452,.46,f.y));
float side=mix(smoothstep(fade.x,fade.y*1.6,f.x),smoothstep(-step1,step1,f.x-post),hall);
body.rgb+=vec3(.03,.05,.13)*hall*exp(-abs(f.x-post)*900.);
c=mix(vec4(body.rgb,body.a*side),c,roof*(1.-side));
}
if(solid>.5&&c.a<.02)discard;
gl_FragColor=vec4(pow(c.rgb,vec3(.45455)),c.a);}`,
      {
        map,
        box: new T.Vector4(sx0, sy0, sx1, sy1),
        img: new T.Vector4(X(x0), y0, X(x1), y1),
        time: 0,
        sway: sway ? 1 : 0,
        ar: ((X(x1) - X(x0)) * aspect) / (y1 - y0),
        solid: solid ? 1 : 0,
        fade: new T.Vector2(...(fade || [0, 0])),
      },
      { transparent: true, depthWrite: solid },
    ),
  );
  layer.name = name;
  layer.renderOrder = solid ? 1 : 0;
  return layer;
}
export function papers(root, point, L, media) {
  const deckY = L(0.633, 0.648, 0.667);
  const lip = L(0.724, 0.745, 0.81);
  const leftLimit = L(0.208, 0.21, 0.222);
  const far = L(-0.048, -0.029, 0.057);
  const neck = L(0.128, 0.122, 0.164);
  const curl = profile([
    [-0.18, 0.61],
    [0.065, L(0.322, 0.29, 0.238)],
    [0.16, L(0.125, 0.124, 0.163)],
    [L(0.248, 0.248, 0.178), L(0.061, 0.07, 0.162)],
    [L(0.3, 0.285, 0.21), L(0.079, 0.087, 0.166)],
    [L(0.358, 0.327, 0.25), neck],
    [L(0.391, 0.363, 0.298), neck + L(0.018, 0.018, 0.013)],
    [L(0.441, 0.423, 0.363), leftLimit - 0.006],
    [L(0.463, 0.449, 0.384), leftLimit],
    [deckY - 0.058, leftLimit - 0.012],
    [deckY + 0.018, leftLimit + 0.037],
  ]);
  const back = profile([
    [-0.18, far],
    [0.3, far],
    [0.488, L(-0.034, -0.02, 0.06)],
    [deckY - 0.068, L(0.042, 0.049, 0.117)],
    [deckY + 0.018, leftLimit - 0.009],
  ]);
  const start = L(0.812, 0.823, 0.894),
    peak = L(0.42, 0.394, 0.31);
  const tip = L(0.691, 0.711, 0.741);
  const top = (u) => peak - L(0.175, 0.192, 0.221) * Math.pow(u, 0.59);
  const roll = (u, v) => {
    const y = mix(-0.18, deckY + 0.018, v),
      a = curl(y),
      b = back(y);
    return [
      mix(b, a, u),
      y,
      4.57 + 0.66 * sin(PI * (u * 0.81 + 0.21)) + 0.39 * sin(v * PI * 3.6) + 0.28 * smooth(0.49, 0.63, y),
    ];
  };
  const right = (u, v) => {
    const y = mix(top(u), lip, v);
    const r = Math.max(0, (y - lip + 0.142) / 0.142);
    const side = start + 0.014 * sin(v * PI) - 0.008 * smooth(0.48, 0.8, v);
    const foot = tip + (side - tip) * Math.sqrt(Math.max(0, 1 - r * r));
    const x = mix(foot, 1.159, u);
    return [x, y, mix(4.76 + 0.86 * sin(u * PI * 1.3) + 0.58 * sin(v * PI), 9.68, smooth(lip - 0.146, lip, y))];
  };
  const wideLeft = L(0, 0, 1) >= 0.5;
  if (wideLeft) {
    refWall(root, point, deckY, media);
    refLayer(
      root,
      point,
      media.refs["right-wall"],
      // Drawn from x 1216 to 1692, moved 14 px in so the lettering clears the frame.
      [1202 / 1670, 120 / 941, 1678 / 1670, 880 / 941],
      4.62,
      "Right reference wall",
      { extend: [0, 0, 1, 0], anchor: 1 },
    );
  }
  // Phones show the walls cut from the owner's portrait reference, anchored
  // to the screen edges. Tablets keep the drawn walls.
  const phone = !wideLeft && L(1, 0, 0) >= 0.5;
  if (phone) {
    const PORTRAIT = { ref: 940 / 1672 };
    refLayer(
      root,
      point,
      media.refs["phone-left-wall"],
      [0, 145 / 1672, 300 / 940, 1165 / 1672],
      4.62,
      "Left reference wall (phone)",
      { ...PORTRAIT, anchor: 0 },
    );
    refLayer(
      root,
      point,
      media.refs["phone-right-wall"],
      [635 / 940, 500 / 1672, 1, 1205 / 1672],
      4.62,
      "Right reference wall (phone)",
      { ...PORTRAIT, anchor: 1 },
    );
  }
  const flat = wideLeft || phone;
  for (const left of flat ? [] : [true, false]) {
    const fn = left ? roll : right;
    const mat = shade(stock, {
      lettering: lettering(left),
      side: left ? -1 : 1,
      bend: L(0.546, 0.51, 0.395),
    });
    mat.vertexShader =
      "attribute vec2 printCoord; varying vec2 printUV;" +
      mat.vertexShader.replace("v=uv;", "v=uv;printUV=printCoord;");
    const geo = surface(100, 176, (u, v) => point(...fn(u, 1 - v)));
    const attr = geo.attributes.uv,
      print = new T.BufferAttribute(new Float32Array(attr.count * 2), 2);
    const x0 = left ? L(0.058, 0.056, 0.121) : start + L(0.032, 0.029, 0.024);
    const y0 = left ? L(0.423, 0.41, 0.353) : L(0.415, 0.39, 0.306);
    const w = left ? L(0.122, 0.117, 0.084) : L(0.119, 0.117, 0.061);
    const h = left ? L(0.171, 0.192, 0.232) : L(0.186, 0.194, 0.285);
    for (let i = 0; i < attr.count; i++) {
      const [x, y] = fn(attr.getX(i), 1 - attr.getY(i));
      print.setXY(i, (x - x0) / w, (y - y0) / h);
    }
    geo.setAttribute("printCoord", print);
    const obj = mesh(root, geo, mat);
    obj.name = left ? "Continuous left sheet" : "Right copy surface";
    // A returned cut edge at the same world depth as the face. Only on the
    // narrow left sheet: on the right wall the sub-pixel strip aliased into a
    // stepped silhouette, so its edge is drawn in the face shader instead.
    if (!left) continue;
    const edge = shade("void main(){gl_FragColor=vec4(mix(vec3(.4,.28,.25),vec3(.97,.87,.8),v.y),1.);}");
    mesh(
      root,
      surface(176, 2, (u, v) => {
        const [x, y, z] = fn(left ? 1 : 0, u);
        return point(x + (left ? 1 : -1) * 0.00076 * v, y, z - 0.018 * v);
      }),
      edge,
    );
  }
  // Turn down the lip into thin, stacked paper leaves. Each pair of
  // boundaries samples the same function so the stack stays closed.
  const leaf = shade(
    `uniform float index;
 void main(){
 float s=v.x,h=v.y;
 vec3 c=mix(vec3(.995,.913,.85),vec3(.339,.312,.34),smoothstep(.015,.89,s));
 c+=vec3(.344,.195,.091)*bell(s-.364,.216);
 c+=vec3(.123,.12,.15)*bell(h-1.,.12);
 c*=1.-.28*smoothstep(.16,.7,s)*bell(h,.32);
 if(index>3.5){
 c=mix(vec3(.045,.029,.05),vec3(.255,.163,.162),h);
 c+=vec3(1.3,.535,.117)*bell(s-.409,.228)*bell(h-.487,.55);
 c+=.62*bell(h-1.,.063);
 }
 if(index==2.)c+=vec3(.68,.28,.079)*bell(h-.92,.12)*bell(s-.44,.22);c+=.029*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);}`,
    { index: 0 },
  );
  function spread(i, u) {
    const k = [-0.167, -0.115, -0.066, -0.032, -0.005, 0.084][i];
    return (
      lip -
      0.001 +
      0.003 * Math.sin(u * PI) +
      L(1.09, 1.12, 1.49) * k * Math.pow(u, 1.84) +
      0.0019 * i * (1 - Math.exp(-u * 52))
    );
  }
  for (let i = 0; i < (flat ? 0 : 5); i++) {
    const m = i ? leaf.clone() : leaf;
    m.uniforms.index.value = i;
    mesh(
      root,
      surface(122, 10, (s, v) => {
        const u = s * s;
        return point(tip + (0.424 - L(0.023, 0.016, 0)) * u, mix(spread(i + 1, u), spread(i, u), v), 9.68 + u * 0.73);
      }),
      m,
    );
  }
  // Narrow copper diffuser follows the paper, with a black metal outer race.
  const trim = shade(
    `uniform float clock;
 void main(){
 float u=v.x,h=v.y;
 float led=bell(h-.706,.116);
 float wave=pow(.5+.5*cos(9.*u-clock*.387),9.);
 vec3 c=vec3(.007,.014,.046)+vec3(.02,.18,.57)*bell(u-.117,.065);
 c+=vec3(.982,.341,.091)*(.81+.52*wave)*smoothstep(.51,.7,h);
 c+=vec3(1.,.67,.34)*led*(.62+.6*wave);
 c+=vec3(.155,.31,.76)*bell(h-.06,.044);
 gl_FragColor=vec4(c,1.);}`,
    { clock: 0 },
  );
  const rim = mesh(
    root,
    surface(120, 12, (s, v) => {
      const u = s * s;
      return point(
        mix(start, 1.159, u),
        top(u) + (v - 0.72) * L(0.018, 0.022, 0.042) * (0.34 + sin(s * PI * 0.84)),
        right(u, 0)[2] + 0.068,
      );
    }),
    trim,
  );
  rim.visible = !flat;
  return { deckY, clock: trim.uniforms.clock, flat, phone };
}
