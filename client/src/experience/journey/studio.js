import { papers, refLayer } from "./paper";
import * as T from "three";
import { mesh, flat, surface, shade, halo, ink, view, PI, TAU, sin, cos, mix, smooth } from "./core";
import { ribbon } from "./media";

// Distances to the original vector contours in local units, used to cut
// concentric milled channels into the face without changing the profile.
function milling(shape) {
  const texture = ink(1024, 1024, (g, w, h) => {
    g.fillStyle = "black";
    g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2);
    g.scale(970, -970);
    g.lineJoin = "round";
    g.globalCompositeOperation = "lighten";
    for (const [index, c] of [shape, ...shape.holes].entries()) {
      const pts = c.getPoints();
      g.beginPath();
      pts.forEach((p) => g.lineTo(p.x, p.y));
      g.closePath();
      for (let i = 94; i >= 1; i -= 1) {
        g.lineWidth = i * 0.002;
        const k = 255 - i * 2.6;
        g.strokeStyle = "rgb(" + (index === 0 ? k : 0) + "," + (index > 1 ? k : 0) + "," + (index === 1 ? k : 0) + ")";
        g.stroke();
      }
    }
  });
  texture.colorSpace = T.NoColorSpace;
  return texture;
}
function polish(mark, height, y) {
  const { pivot, shell, shape } = mark;
  pivot.rotation.y = -0.249;
  const mat = shade(
    `uniform sampler2D relief,city;uniform float size,cy;
 void main(){
 vec3 n=normalize(N);vec3 I=normalize(P-cameraPosition);
 vec3 R=reflect(I,n);
 vec2 q=vec2(P.x,P.y-cy)/size;
 // Carry the two swept seams over the face only. The aperture walls and
 // outer contour are driven by the original three SVG subpaths and outline.
 vec3 rim=textureLod(relief,v*.947265625+.5,.75).rgb;
 float lens=(1.-rim.b)*.098;
 float outer=(1.-rim.r)*.098, hole=(1.-rim.g)*.098;
 float a=atan(R.x,R.z);
 float face=smoothstep(.77,.986,n.z);
 float y=q.y,x=q.x;
 float t=abs(y)-.221;
 float bend=length(vec2(max(t,0.),x*sign(y)-.11))-.278;
 float arc=smoothstep(.04,.28,abs(y))*(1.-smoothstep(.05,.144,x*sign(y)))*face;
 float key=bell(y-.308,.119)+.79*bell(y+.284,.092);
 float flank=smoothstep(.229,.41,abs(x));
 float k=bell(sin(a*4.92+.53*P.x-.18*P.y),.125);
 vec3 reflection=pow(texture2D(city,vec2(fract(.455+.42*a),.68-.21*R.y)).rgb,vec3(.6));
 vec3 dark=vec3(.004,.012,.043);
 vec3 ink=vec3(.006,.113,.429);
 vec3 azure=vec3(.031,.343,.976);
 vec3 c=dark+ink*(.166+.38*k+.45*key*flank);
 c+=reflection*(.045+.137*k);
 // Grazing cobalt light runs across the bevel then falls off into navy.
 float grazing=bell(outer-.007,.011)*face;
 c+=azure*grazing*(.167+.77*key+.46*bell(x-.268,.08));
 c+=ink*bell(y-.391,.076)*(.27+1.24*bell(x-.281,.18));
 c+=azure*bell(y+.376,.122)*(.13+.412*bell(x-.174,.178));
 c+=blue*key*(.49+.51*k)*(1.-face);c+=vec3(.055,.2,.8)*bell(sin(12.*a),.21)*(1.-face);
 c+=vec3(.34,.79,1.)*bell(outer-.002,.005)*key*face;
 float seam=bell(outer-.032,.0019)+bell(outer-.071,.0026);
 c*=1.-.97*sat(seam)*face;
 c+=azure*bell(outer-.028,.0018)*.165*face;
 // The reveal belongs to the inner cut of each opening. No gold on the face.
 float strip=(1.-smoothstep(.03,.041,hole))*face;
 float gloss=bell(hole-.011,.008);
 vec3 returnLight=mix(vec3(.121,.084,.076),vec3(.99,.556,.28),.23+.61*key);
 returnLight+=vec3(.47,.452,.386)*gloss;
 returnLight+=reflection*.46;
 returnLight*=.79+.21*step(.021,hole);
 returnLight+=vec3(.42,.51,.72)*bell(y+.159,.078);
 returnLight+=vec3(.14,.057,.031)*bell(y-.148,.03);
 returnLight-=vec3(.23,.137,.048)*bell(hole-.026,.0022);
 returnLight=mix(returnLight,vec3(.124,.355,.994),.86*smoothstep(.231,.377,-y));
 c=mix(c,returnLight,strip);
 c*=1.-.81*bell(hole-.064,.012)*face;
 c+=ink*.38*bell(hole-.077,.009)*face;
 c*=1.-.61*bell(lens-.041,.0036)*face;
 c+=azure*.25*bell(lens-.035,.008)*face*key;
 c+=vec3(.064,.232,.72)*bell(x+.346,.033)*bell(y-.25,.12);
 // The overlapping lips have different illumination above and below.
 c*=1.-.92*arc*bell(bend-.019,.026);
 c+=arc*azure*bell(bend+.009,.014)*(.27+.28*key);
 c+=arc*vec3(.24,.73,1.)*bell(bend,.0026)*(.19+.89*step(0.,y));
 c*=1.-.92*arc*bell(bend+.047,.002);
 float cheek=bell(bend+.026,.022)*arc;
 c+=azure*.49*cheek*(.52+key);
 c*=1.-.83*bell(bend-.033,.028)*arc;
 c+=vec3(.066,.39,.91)*bell(outer-.009,.012)*bell(y-.308,.143);
 c+=vec3(.043,.214,.503)*bell(y+.338,.062)*bell(x-.215,.134);
 c+=.007*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);}`,
    { size: height, cy: y, relief: milling(shape), city: null },
  );
  // Some near-collinear cap triangles export reversed normals. Both cap
  // planes are known exactly, so orient them without changing any vertices.
  const geo = shell.geometry;
  const { normal, position } = geo.attributes;
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i);
    if (z === max.z) normal.setXYZ(i, 0, 0, 1);
    if (z === min.z) normal.setXYZ(i, 0, 0, -1);
  }
  normal.needsUpdate = true;
  shell.material.dispose();
  // Use local XY on both bevels and caps. The stock side UVs run along Z.
  mat.vertexShader = mat.vertexShader.replace("v=uv;", "v=position.xy;");
  shell.material = mat;
  for (const obj of pivot.children) {
    if (obj === shell) continue;
    if (obj.material.uniforms.mode) {
      obj.material.fragmentShader = obj.material.fragmentShader.replace(
        "gl_FragColor=vec4(c,1.);",
        `
 c=vec3(1.,.59,.29)*(.24+.138*sin(3.*P.y)+.065*seam)+vec3(1.,.87,.74)*bell(P.z,.108);
 gl_FragColor=vec4(c,1.);`,
      );
    } else {
      const tone = obj.material.uniforms.tone.value;
      tone.multiplyScalar(tone.x > 0.5 ? 0.53 : 0.65);
    }
  }
  return mat;
}

function alloy(city, gold = 0) {
  return shade(
    `uniform sampler2D env;uniform float gold;
 void main(){
 vec3 n=normalize(N);vec3 r=reflect(normalize(P-cameraPosition),n);
 float a=atan(r.x,r.z);
 vec3 e=pow(texture2D(env,vec2(fract(.5+.46*a),.61+.27*r.y)).rgb,vec3(.52));
 float k=bell(sin(a*3.1-.48),.062);
 float s=bell(sin(a*3.1+.65),.14);
 float l=bell(sin(a*5.1-.47+P.x*.25),.16);
 vec3 c=vec3(.009,.016,.046)+e*(.24+.46*k);
 c+=vec3(.22,.5,1.)*(.23*l+.78*s+.34*bell(r.y,.2));
 c+=vec3(1.,.49,.24)*(.17*l+1.13*k+.11*gold);
 c+=vec3(1.,.94,.86)*bell(sin(a*3.1-.48),.011);
 c*=.57+.45*abs(n.z)+.25*gold;
 gl_FragColor=vec4(c,1.);}`,
    { env: city, gold },
  );
}
function collar(root, city, r, cy, dir) {
  const rotor = new T.Group();
  root.add(rotor);

  const metal = alloy(city);
  const path = [
    [r - 0.43, 0.1],
    [r - 0.43, -0.087],
    [r - 0.396, -0.145],
    [r - 0.36, -0.158],
    [r - 0.074, -0.158],
    [r, -0.1],
    [r, 0.084],
    [r - 0.03, 0.12],
    [r - 0.43, 0.1],
  ];
  mesh(
    rotor,
    new T.LatheGeometry(
      path.map((p) => new T.Vector2(...p)),
      192,
    ),
    metal,
  );
  const underside = shade(`void main(){
 float a=atan(P.x,P.z);
 float blend=.5+.5*sin(a*4.+.15);
 float hot=bell(P.x-1.41,.49)+.87*bell(P.x+1.72,.27);
 vec3 c=vec3(.029,.039,.098)+vec3(.147,.2,.386)*(.26+.37*blend);
 c+=vec3(.81,.286,.083)*hot+vec3(.131,.21,.28)*bell(P.x+.24,.64);
 c+=vec3(1.,.48,.24)*bell(v.y-.086,.064)*(.82+hot);
 c+=blue*bell(v.y-.9,.055)*blend;
 gl_FragColor=vec4(c,1.);}`);
  mesh(
    rotor,
    surface(168, 3, (u, v) => [
      (r - 0.515 + v * 0.46) * sin(u * TAU),
      -0.166 + 0.0025 * v,
      (r - 0.515 + v * 0.46) * cos(u * TAU),
    ]),
    underside,
  );
  const belt = shade(
    `uniform float time;
 void main(){
 float a=v.x*6.283185;
 float b=fract(a*14.);
 float blueLine=bell(sin(a*2.+time),.055);
 float hot=bell(cos(a*3.5-time*.62),.076);
 vec3 c=vec3(.02,.04,.085)+blue*(.15+.18*sin(a*6.)+.72*blueLine);
 c+=vec3(1.,.47,.25)*hot*.85;
 c*=smoothstep(0.,.07,b);
 c+=vec3(.3,.63,1.)*bell(v.y-.98,.04);
 c+=vec3(.16,.486,1.)*bell(v.y-.022,.066);
 gl_FragColor=vec4(c,1.);}`,
    { time: 0 },
  );
  mesh(rotor, new T.CylinderGeometry(r + 0.002, r + 0.002, 0.184, 192, 1, true), belt);
  for (const [rad, y, col, s] of [
    [r - 0.02, 0.116, 0x94ceff, 0.009],
    [r - 0.394, -0.146, 0xff9157, 0.015],
    [r - 0.06, -0.156, 0x142347, 0.006],
    [r - 0.44, 0.195, 0x4f87f7, 0.006],
  ]) {
    const pipe = mesh(rotor, new T.TorusGeometry(rad, s, 6, 192), flat(col), 0, y);
    pipe.rotation.x = PI / 2;
  }
  for (let j = 0; j < 9; j++) {
    let a = (TAU * j) / 9;
    halo(rotor, r * sin(a), -0.14, r * cos(a), 1.5, 0.67, j % 3 === 0 ? 0xff5a18 : 0x124aff, 0.64);
  }
  return (t) => {
    rotor.position.y = cy + 0.044 * sin(0.43 * t + dir);
    rotor.rotation.set(
      0.058 * dir + 0.022 * sin(0.21 * t),
      dir * t * 0.07,
      0.086 * dir + 0.024 * sin(0.25 * t + dir),
      "ZXY",
    );
    belt.uniforms.time.value = t * 0.12;
  };
}
function mezzanine(root, point, glow, city) {
  // Blackened steel reveals and individual glass mullions under the left sheet
  const curved = (u, t) => {
    const a = 1.52 * u;
    const x = 0.027 + 0.316 * sin(a);
    const y = 0.666 + 0.029 * (1 - cos(a)) + 0.141 * t * (1 - 0.58 * (1 - cos(a)));
    return point(x, y, 9.29 - 3.67 * (1 - cos(a)));
  };
  const material = shade(
    `uniform sampler2D env;void main(){
 float t=1.-v.y;
 float x=v.x;
 vec3 c=pow(texture2D(env,vec2(.017+.271*x,.551+.167*t)).rgb,vec3(.46));
 float post=fract(x*15.);
 c*=.56+.37*step(.031,post);
 c+=vec3(.278,.57,1.)*bell(post-.031,.009);
 c+=vec3(.99,.421,.167)*bell(t-.89,.045);
 if(t<.185||t>.91){
 c=vec3(.009,.014,.053)+vec3(.054,.24,.84)*.26*bell(x-.28,.12);
 c+=vec3(.331,.56,1.)*bell(t-.019,.012)*1.62;
 c+=vec3(.95,.54,.25)*bell(t-.92,.014);
 }
 c+=blue*bell(x-.09,.094)*bell(t-.044,.12);
 gl_FragColor=vec4(c,1.);}`,
    { env: city },
  );
  mesh(
    root,
    surface(80, 4, (u, v) => curved(u, 1 - v)),
    material,
  );
  glow(0.15, 0.673, 9.54, 4.92, 0.43, 0x114cff, 2);
  glow(0.19, 0.678, 9.55, 2.82, 0.136, 0x89ceff, 1.91);
  glow(0.193, 0.787, 9.56, 3.37, 0.32, 0xff5422, 1);
}
function pavement(root, target, H, W, horizon, city, compact) {
  const mat = shade(
    `uniform sampler2D reflected,env;
 uniform vec2 viewport;uniform float extent,height,line,portrait;
 void main(){
 vec2 st=gl_FragCoord.xy/viewport;
 float y=1.-line-st.y;
 vec2 p=P.xz;
 float g=noise(p*vec2(27.,130.))+.54*noise(p*vec2(6.,34.))+.23*noise(p*vec2(63.,690.))-.885;
 // Beyond the original eye plane, fade the practicals into dark floor.
 float lens=15./max(1.,15.-p.y);
 float x=mix(.537,.5,portrait)+p.x/extent*lens;
 float depth=mix(.68/height,.060,portrait)*lens;
 float k=sat((depth-.03)*3.72);
 vec2 uv=vec2(st.x,2.*(1.-line)-st.y)+vec2(.002,.008)*g;
 vec3 mirror=texture2D(reflected,uv).rgb;
 vec3 base=pow(texture2D(env,vec2((st.x-.037)/.994,.717+.28*k+g*.005)).rgb,vec3(.4545));
 vec3 c=mix(mirror*.73,base,.44+.55*smoothstep(.031,.161,depth));
 c*=.78+.27*g;
 c+=vec3(.027,.035,.085)*(.78+g);
 float l=sat((depth-.046)*3.77);
 float left=.452-.295*sqrt(l)+.036*cos(3.91*l);
 float right=.652+.48*pow(l,1.93)-.069*sin(l*4.75);
 if(portrait>0.){
   float extension=max(0.,(depth-.311)*3.77);
   left=mix(left,.27+.134*sin(5.64*l+.35)-.483*l-.92*extension,portrait);
   right=mix(right,.792-.207*sin(4.21*l+.23)+.149*l+1.21*extension,portrait);
   c=mix(c,mirror*.66,.26*portrait*(1.-l));
   c*=1.-.67*portrait*smoothstep(.66,1.22,k);
 }
 float d=min(abs(x-left),abs(x-right));
 float s=.00098+.0068*l;
 c*=1.-.41*bell(d-s*1.23,.016);
 c*=1.-.87*bell(.833+(x-.737)*.305-(1.-st.y),.014)*smoothstep(.721,.78,x);
 c*=1.-.68*bell(1.-st.y-.764,.009)*bell(x-.537,.146);
 c*=1.-.67*bell(1.-st.y-.803,.012)*bell(x-.196,.155);
 float amount=smoothstep(.052,.078,depth)*(1.-smoothstep(11.67,13.3,p.y));
 c+=.795*amount*(vec3(1.,.29,.086)*(.44*bell(d,4.*s)+.21*bell(d,13.*s))+
 vec3(1.,.526,.284)*bell(d,s)*2.36+blue*bell(d-s*1.9,s*.43)*.4);
 c+=vec3(.08,.19,.53)*bell(x-.537,.022)*(.31+g)*sat(1.-k);
 c*=1.-.51*smoothstep(.74,1.12,k)*abs(st.x-.54);
 c=mix(c,vec3(.009,.021,.048),smoothstep(12.7,15.,p.y));
 gl_FragColor=vec4(c,1.);}`,
    {
      reflected: target.texture,
      env: city,
      line: horizon,
      extent: W,
      height: H,
      portrait: +compact,
      viewport: new T.Vector2(),
    },
  );
  const floor = mesh(root, new T.PlaneGeometry(110, 55), mat);
  floor.rotation.x = -PI / 2;
  return floor;
}

export function studio(media, aspect, monument) {
  const root = new T.Scene(),
    cam = new T.PerspectiveCamera(),
    mirror = cam.clone();
  const pad = smooth(0.54, 0.91, aspect),
    wide = smooth(0.91, 1.66, aspect);
  const L = (phone, tablet, desktop) => mix(mix(phone, tablet, pad), desktop, wide);
  const H = Math.max(L(16.1, 14.8, 12), 9.72 / aspect),
    W = H * aspect,
    eye = H * L(0.061, 0.057, 0.053),
    horizon = L(0.625, 0.636, 0.689),
    mid = L(0.5, 0.505, 0.537);
  const city = media.forum,
    target = new T.WebGLRenderTarget(1, 1);
  const point = (x, y, z) => [(x - mid) * W * (1 - z / 15), eye + (horizon - y) * H * (1 - z / 15), z];
  const glow = (x, y, z, w, h, c, p) => halo(root, ...point(x, y, z), w * (1 - z / 15), h * (1 - z / 15), c, p);
  root.background = new T.Color(0x020819);
  mesh(
    root,
    surface(4, 4, (u, v) =>
      point(mid + (u - 0.5) * L(1.27, 1.15, 1.07), horizon + 0.031 + L(0.991, 1.04, 1.08) * (0.294 - v), -21),
    ),
    shade(
      `uniform sampler2D env;void main(){
vec3 c=pow(texture2D(env,vec2(v.x,1.-v.y)).rgb,vec3(.45455));
gl_FragColor=vec4(c*(.85-.63*smoothstep(.8,.99,v.y)),1.);}`,
      { env: city },
    ),
  );
  const shaft = shade(
    `void main(){
float x=abs(v.x-.5);
float ray=pow(noise(vec2(v.x*563.,.5)),6.);
vec3 col=blue*(.613*bell(x,.128)+ray*bell(x,.23)*2.43);
col+=vec3(.52,.86,1.)*bell(x,.018)*1.43;
col+=vec3(.11,.79,1.)*bell(x-.067,.0028);
gl_FragColor=vec4(col*smoothstep(.0,.05,v.y)*(1.-smoothstep(.34,.62,v.y))*(1.-smoothstep(.37,.5,x)),1.);}`,
    {},
    { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
  );
  const height = Math.min(W * 0.492, H * L(0.234, 0.302, 0.39));
  const cy = eye + (horizon - L(0.483, 0.481, 0.463)) * H;
  mesh(root, new T.PlaneGeometry(W * L(0.49, 0.46, 0.39), H * 1.33), shaft, 0, H * 0.665 - 0.5, -3.9);
  glow(mid, horizon, -3, 10, 2.2, 0xffab89, 0.55);
  glow(mid, 0.47, -2.8, 8.9, 7, 0xfba472, 0.78);
  glow(mid, horizon - 0.038, -3, 12, 1.56, 0x1c51ff, 0.41);
  const { deckY, clock: lightClock, flat: refScene, phone } = papers(root, point, L, media);
  const mark = monument(root, height, cy);
  polish(mark, height, cy).uniforms.city.value = city;
  // Wide layouts show the owner's reference mark (the owner's choice); the
  // 3D mark and its own glows stay for narrow layouts and the hero checks.
  mark.pivot.visible = !refScene;
  for (const side of refScene ? [] : [-1, 1]) {
    const x = mid + (side * 0.34 * height) / W;
    glow(x, 0.376, 0.98, 1.37, 2.4, 0x005aff, 0.735);
    glow(x, 0.353, 1.08, 0.74, 0.19, 0x4abdff, 0.72);
    glow(mid + (side * height * 0.28) / W, 0.57, 0.98, 1.54, 1.3, 0x1357ff, 0.49);
  }
  if (!refScene) {
    glow(mid + 0.036, 0.321, 1.2, 1.23, 0.26, 0x1b6fff, 0.94);
    glow(mid + 0.081, 0.595, 0.98, 1.44, 0.57, 0x005cff, 0.87);
    glow(mid - (height * 0.28) / W, 0.387, 1.2, 1.14, 0.35, 0x208aff, 1.24);
    glow(mid + (height * 0.309) / W, 0.577, 1.13, 1.21, 0.31, 0x159aff, 1.15);
  }
  // Wide layouts show the owner's reference for the mark, the stage and the
  // floor (flat layers). The two 3D collars spin about themselves in opposite directions with a
  // small tilt on every layout (the owner preferred them to the flat rings).
  const rings = phone
    ? []
    : [
        collar(root, city, W * L(0.144, 0.129, 0.107), eye + H * (horizon - L(0.325, 0.293, 0.24)), 1),
        collar(root, city, W * L(0.207, 0.19, 0.166), eye + H * (horizon - L(0.228, 0.162, 0.085)), -1),
      ];
  if (refScene) {
    // On screens wider than the reference the drawn floor is not repeated:
    // its sides fade into the hall's own floor, which spans every width, and
    // only the roof the left wall stands on runs on to the screen edge.
    const wider = aspect > 1.84;
    // The mark stands on the stage at z 0, so the front ribbon passes in
    // front of it and the back ribbons pass behind it. It is drawn after
    // everything behind it, so its cut edge blends instead of stepping.
    refLayer(
      root,
      point,
      phone
        ? media.refs["phone-logo"]
        : media.refs["ref-logo"],
      phone ? [330 / 940, 632 / 1672, 650 / 940, 968 / 1672] : [764 / 1670, 236 / 941, 1146 / 1670, 644 / 941],
      0,
      "Reference mark",
      { solid: true, ...(phone ? { ref: 940 / 1672 } : {}) },
    );
    refLayer(
      root,
      point,
      phone
        ? media.refs["phone-plate"]
        : media.refs["ref-floor"],
      phone ? [0, 0, 1, 1] : [146 / 1670, 602 / 941, 1720 / 1670, 1],
      phone ? -14 : -12,
      phone ? "Reference scene (phone)" : "Reference floor and stage",
      phone
        ? { extend: [1, 1, 1, 1], mirror: true, ref: 940 / 1672 }
        : wider
          ? { extend: [1, 0, 0, 0], fade: [8 / 1574, 60 / 1574] }
          : { extend: [1, 0, 0, 0], mirror: true },
    );
  }
  const deck = (x, y, z) =>
    point(L(0.274, 0.282, 0.348) + (x - 0.343) * L(1.32, 1.19, 1.21), deckY + (y - 0.666) * L(0.493, 0.625, 0.917), z);
  if (!refScene)
    mezzanine(
      root,
      deck,
      (x, y, z, w, h, c, p) =>
        halo(root, ...deck(x, y, z), w * (1 - z / 15) * L(0.43, 0.58, 0.87), h * (1 - z / 15), c, p * 0.68),
      city,
    );
  const pod = shade(
    `uniform sampler2D city; void main(){
float x=v.x,h=v.y;
vec3 c=pow(texture2D(city,vec2(.82+.155*x,.529+.175*(1.-h))).rgb,vec3(.4545));
c*=.5+.41*step(.036,fract(x*11.));
c=mix(vec3(.009,.019,.046),c,smoothstep(.08,.119,h)*(1.-smoothstep(.79,.82,h)));
c+=warm*(bell(h-.126,.023)+.72*bell(h-.794,.026));
c+=blue*bell(h-.975,.022)*.87;
gl_FragColor=vec4(c,1.);}`,
    { city },
  );
  if (!refScene)
    mesh(
      root,
      surface(62, 8, (u, v) =>
        point(
          L(0.684, 0.693, 0.77) + 0.28 * (1 - cos(u * PI * 0.5)),
          horizon +
            0.063 -
            L(0.102, 0.127, 0.188) * v +
            0.029 * cos(u * PI) * (0.095 + 0.905 * v) -
            0.028 * v * sin(u * PI),
          2.13 + sin(PI * u),
        ),
      ),
      pod,
    );
  const steel = alloy(city, 0.36);
  for (let j = 0; j < (refScene ? 0 : 3); j++) {
    const r = W * L(0.143, 0.154, 0.141) - j * W * 0.018;
    mesh(root, new T.CylinderGeometry(r, r + 0.07, 0.16, 136), steel, 0, 0.086 + j * 0.184, 0);
    mesh(
      root,
      new T.CylinderGeometry(r, r, 0.022, 136, 1, true),
      flat(j === 2 ? 0x98bfff : 0xffb282),
      0,
      0.174 + j * 0.184,
      0,
    );
    halo(root, -0.89, 0.183 + j * 0.173, r, 2.8, 0.74, 0xff6016, 1.3);
    halo(root, 0.94, 0.18 + j * 0.172, r, 1.16, 0.62, 0x0c58ff, 1.19);
  }
  // On wide layouts the back ribbon stops and fades just short of the right
  // wall instead of running into it.
  const screenAspect = view.w / view.h;
  const wallLeft = phone ? 1 - (1 - 787 / 940) * (940 / 1672 / screenAspect) : 1 - 0.107 * (1670 / 941 / screenAspect);
  const backEnd = Math.asin(Math.min(1, (wallLeft - 0.015 - mid) / 0.515));
  const ribbons = [
    ribbon(
      root,
      media,
      0,
      (u) => {
        const a = (u - 0.5) * 6.12;
        const x = mid + L(0.036, 0.048, 0.04) + L(0.225, 0.227, 0.216) * sin(a);
        const y = L(0.543, 0.55, 0.542) - L(0.06, 0.071, 0.087) * sin(a) - 0.037 * (1 - cos(a)) + 0.006 * cos(2 * a);
        const z = 3.36 * cos(a);
        return [...point(x, y, z), (0.592 + 0.415 * cos(a)) * (1 - z / 15)];
      },
      phone ? 8 : L(10, 12, 15),
      H * (phone ? 0.064 : L(0.052, 0.06, 0.086)),
    ),
    ribbon(
      root,
      media,
      1,
      (u) => {
        const a = refScene ? -PI / 2 + u * (PI / 2 + backEnd) : (u - 0.5) * PI,
          x = mid + 0.515 * sin(a),
          y = L(0.427, 0.418, 0.389) - 0.078 * sin(a) - L(0.195, 0.243, 0.341) * (1 - cos(a)),
          z = -1.5 - 6 * cos(a);
        return [...point(x, y, z), 1 - z / 15];
      },
      phone ? 8 : L(10, 12, 15),
      H * (phone ? 0.07 : L(0.06, 0.073, 0.104)),
      refScene ? 0.86 : 0,
    ),
    ribbon(
      root,
      media,
      2,
      (u) => {
        const a = (u - 0.5) * PI,
          x = mid + 0.442 * sin(a),
          y = horizon - 0.004 - 0.113 * (1 - cos(a)) - 0.029 * sin(a * 3),
          z = -4 - 5 * cos(a);
        return [...point(x, y, z), 1 - z / 15];
      },
      phone ? 9 : L(12, 14, 17),
      H * (phone ? 0.036 : L(0.026, 0.029, 0.039)),
    ),
  ];
  // The front ribbon goes on top of the flat mark's blended edge.
  if (refScene) ribbons[0].o.renderOrder = 2;
  const floor = pavement(root, target, H, W, horizon, city, 1 - wide);
  floor.visible = !refScene;
  function render(gl, out, t, retreat, px, py, quality) {
    // With the flat reference layers a camera pull-back would slide them
    // apart (they sit at different depths), so the page the Book captures
    // keeps the hero's own framing on wide layouts.
    cam.position.set(px * 0.252, eye + py * 0.088, 15 + (refScene ? 0 : retreat * L(0.65, 0.78, 0.95)));
    cam.fov = (2 * Math.atan(H / 30) * 180) / PI;
    cam.aspect = aspect;
    cam.near = 0.1;
    cam.far = 120;
    cam.lookAt(0, eye, 0);
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = 1 - 2 * mid;
    cam.projectionMatrix.elements[9] = 2 * horizon - 1;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
    lightClock.value = t;
    rings.forEach((fn) => fn(t));
    mirror.copy(cam);
    mirror.position.y = -cam.position.y;
    mirror.rotation.x = -cam.rotation.x;
    mirror.updateMatrixWorld();
    const w = out?.width || gl.domElement.width,
      h = out?.height || gl.domElement.height;
    const s = Math.min(quality > 1 ? 0.25 : 0.5, 980 / Math.max(w, h));
    target.setSize(Math.ceil(w * s), Math.ceil(h * s));
    if (!refScene) {
      floor.visible = false;
      gl.setRenderTarget(target);
      gl.render(root, mirror);
      floor.visible = true;
      floor.material.uniforms.viewport.value.set(w, h);
    }
    gl.setRenderTarget(out);
    gl.render(root, cam);
  }
  return { root, cam, render, ribbons, mark, target };
}
