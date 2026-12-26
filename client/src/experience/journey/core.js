import * as T from "three";
// Size of the shared canvas in CSS pixels. It is not always the window: a
// scrollbar or a phone's address bar can make the two differ.
export const view = { w: 1920, h: 1080 };
export const { PI, sin, cos, abs, pow } = Math,
  TAU = PI * 2;
export const clamp = (x) => Math.min(1, Math.max(0, x)),
  smooth = (a, b, x) => {
    const u = clamp((x - a) / (b - a));
    return u * u * (3 - 2 * u);
  },
  mix = (a, b, t) => a + (b - a) * t;
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat);
  parent.add(o);
  o.position.set(x, y, z);
  return o;
}
export const flat = (c, map = null) => new T.MeshBasicMaterial({ color: c, map, side: T.DoubleSide });
export function surface(nx, ny, fn) {
  const g = new T.PlaneGeometry(1, 1, nx, ny),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const { uv } = g.attributes;
    p.setXYZ(i, ...fn(uv.getX(i), uv.getY(i)));
  }
  g.computeVertexNormals();
  return g;
}
export function ink(w, h, draw) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  let g = c.getContext("2d");
  draw(g, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function grain(g, w, h, n = 16) {
  const pixels = g.getImageData(0, 0, w, h),
    a = pixels.data;
  let s = 111;
  for (let i = 0; i < a.length; i += 4) {
    s = (s * 16807) % 2147483647;
    const k = n * (s / 2147483647 - 0.5);
    a[i] += k;
    a[i + 1] += k;
    a[i + 2] += k;
  }
  g.putImageData(pixels, 0, 0);
}
export const vert = `varying vec2 v; varying vec3 P,N;
void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);P=p.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`;
export const prefix = `varying vec2 v; varying vec3 P,N;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
float bell(float a,float w){return exp(-abs(a)/w);}
vec3 blue=vec3(.035,.32,1.);vec3 warm=vec3(1.,.28,.066);
`;
export function shade(body, values = {}, extras = {}) {
  const uniforms = Object.fromEntries(Object.entries(values).map(([k, value]) => [k, { value }]));
  return new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: vert,
    fragmentShader: prefix + body,
    ...extras,
  });
}
export function halo(parent, x, y, z, w, h, c, intensity = 1) {
  const m = shade(
    `uniform vec3 tint;uniform float power;void main(){
 float d=length(v-.5)*2.;gl_FragColor=vec4(tint*power*pow(max(0.,1.-d),3.),1.);}`,
    { tint: new T.Color(c).convertLinearToSRGB(), power: intensity },
    { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
  );
  return mesh(parent, new T.PlaneGeometry(w, h), m, x, y, z);
}
export function metal(mode = 0) {
  return shade(
    `uniform float mode;
 void main(){
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
 vec3 I=normalize(P-cameraPosition);vec3 R=reflect(I,n);
 float f=pow(1.-abs(dot(n,I)),3.);
 float a=atan(R.x,R.z)+P.x*.085+P.y*.113;
 float y=R.y+.049*P.y;
 float studio=.48+.49*cos(7.*a+1.7*y);
 float seam=bell(sin(9.*a+.57*y),.065);
 float strip=bell(sin(3.3*a+y),.23);
 float rim=bell(y-.39,.027)+bell(y+.42,.08);
 float glint=bell(sin(a*3.3+y),.032);
 float up=sat(n.y);
 vec3 c=vec3(.015,.031,.086)+blue*(.16*studio+.19*strip+.075*seam+.12*up);
 c+=vec3(.31,.53,1.)*(rim*.64+.71*glint+.27*seam*studio+.28*f);
 c+=vec3(1.,.48,.27)*(bell(sin(a*2.5-.8),.09)+.5*bell(y+.14,.11))*smoothstep(-.1,.7,-n.y+.32);
 if(mode>.5){
 float u=P.y*.64+P.x*.58+R.x;
 c=vec3(.006,.019,.08)+blue*(.06+.31*pow(.5+.5*sin(2.*u),4.)+.41*strip+.32*f)+vec3(.18,.52,1.)*(.90*glint+.65*rim+.15*seam);
 c+=vec3(.36,.71,1.)*bell(u-2.65,.1)*.81;
 c+=blue*.15*n.y;
 if(mode>1.5)c=mix(c,vec3(.98,.48,.28)*(.48+strip+.6*studio)+seam*.45+glint,.88);
 }
 c+=(hash(gl_FragCoord.xy)-.5)*.026;
 gl_FragColor=vec4(c,1.);
 }`,
    { mode },
  );
}
export function disposeTree(root) {
  const items = new Set();
  root.traverse((o) => {
    if (o.geometry) items.add(o.geometry);
    if (o.material) {
      for (let m of [o.material].flat()) {
        items.add(m);
        if (m.map) items.add(m.map);
        for (let u of Object.values(m.uniforms || {}))
          if (u.value?.isTexture && !u.value.isRenderTargetTexture) items.add(u.value);
      }
    }
  });
  items.forEach((o) => {
    if (!o.userData?.keep) o.dispose();
  });
  root.clear();
}
