import * as T from "three";
import { mesh, shade, mix, clamp } from "./core";

// The cover and the block of pages under the open spread. In the resting shot
// they are the owner's picture: every point starts on the outline it has there
// and carries the picture with it. As the camera leaves, the points move to a
// true, straight book, so it can be seen from any side.
// Outlines are in plate pixels, from the outer top corner to the binding.
const OUTLINES = {
  spread: {
    left: {
      side: [
        [730, 503],
        [783, 760],
        [880, 1431],
      ],
      rim: [
        [694, 497],
        [829, 1463],
      ],
      foot: [
        [880, 1431],
        [1620, 1353],
        [1694, 1357],
      ],
      rimFoot: [
        [829, 1463],
        [1600, 1375],
        [1650, 1392],
        [1697, 1387],
      ],
    },
    right: {
      side: [
        [2323, 441],
        [2560, 1278],
      ],
      rim: [
        [2338, 440],
        [2450, 830],
        [2500, 980],
        [2585, 1293],
      ],
      foot: [
        [2560, 1278],
        [1760, 1337],
        [1694, 1357],
      ],
      rimFoot: [
        [2585, 1293],
        [1780, 1352],
        [1745, 1380],
        [1697, 1387],
      ],
    },
  },
  // The single-page picture ends just past the binding, so it has no left side.
  page: {
    right: {
      side: [
        [1146, 490],
        [1157, 954],
        [1174, 1378],
        [1206, 1666],
      ],
      rim: [
        [1170, 490],
        [1187, 742],
        [1203, 1060],
        [1219, 1378],
        [1232, 1693],
      ],
      foot: [
        [1206, 1666],
        [954, 1671],
        [424, 1673],
        [318, 1681],
      ],
      rimFoot: [
        [1232, 1693],
        [827, 1693],
        [419, 1696],
        [397, 1717],
        [329, 1730],
      ],
    },
  },
};
// Along the left page the picture still holds a hair of the landing artwork.
// Once the page has turned, that hair takes the colour of the new page.
export const mend = `
uniform vec4 seam;uniform float mended;
vec3 whole(vec3 c,vec2 at){
 vec2 d=seam.zw-seam.xy;float k=clamp(dot(at-seam.xy,d)/max(dot(d,d),1.),0.,1.);
 float near=1.-smoothstep(9.,13.,length(at-seam.xy-d*k));
 float old=max(smoothstep(0.,.08,c.b-.87*c.r),1.-smoothstep(.5,.74,dot(c,vec3(.3,.59,.11))));
 return mix(c,vec3(.922,.839,.784),near*old*mended);}
`;
const FLOOR = -0.03, // where the pages meet the cover
  BACK = -0.0805; // where the cover meets the board

function along(line, t) {
  let total = 0;
  const d = line.slice(1).map((p, i) => {
    const l = Math.hypot(p[0] - line[i][0], p[1] - line[i][1]);
    total += l;
    return l;
  });
  let s = clamp(t) * total;
  for (let i = 0; i < d.length; i++) {
    if (s <= d[i] || i === d.length - 1) {
      const k = clamp(s / d[i]);
      return [mix(line[i][0], line[i + 1][0], k), mix(line[i][1], line[i + 1][1], k)];
    }
    s -= d[i];
  }
}

export function cover(root, { layout, plate, edges, unproject, rect, project }) {
  const O = OUTLINES[layout];
  const position = [],
    rest = [],
    kind = [],
    index = [];
  const [X0, X1, Y] = rect,
    inset = 0.052;
  // One strip of quads between two rows of points. shown: the picture has it.
  function strip(rows, part, shown) {
    const n = rows[0].length,
      start = position.length / 3;
    rows.forEach((row, j) =>
      row.forEach(({ a, b }, i) => {
        rest.push(...a.toArray());
        position.push(...b.toArray());
        kind.push(part + (j ? 0.4 : 0), shown ? 1 : 0, i / (n - 1), j / (rows.length - 1));
      }),
    );
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const q = start + j * n + i;
        index.push(q, q + 1, q + n + 1, q, q + n + 1, q + n);
      }
  }
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const picture = (p) => unproject(p[0], p[1], FLOOR);
  for (const [name, sign] of [
    ["left", -1],
    ["right", 1],
  ]) {
    const E = edges[name],
      o = O?.[name],
      outerX = sign < 0 ? X0 : X1,
      innerX = outerX - sign * inset;
    const sides = [
      // free edge, foot, head: page row, then its straight place on the block and the rim
      [
        "side",
        "rim",
        E.side,
        (t) => [V(innerX, mix(Y - inset, inset - Y, t), FLOOR), V(outerX, mix(Y, -Y, t), FLOOR)],
      ],
      [
        "foot",
        "rimFoot",
        E.foot,
        (t) => [V(mix(innerX, 0.02, t), inset - Y, FLOOR), V(mix(outerX, 0.02, t), -Y, FLOOR)],
      ],
      [
        null,
        null,
        E.head,
        (t) => [V(mix(innerX, 0.02, t), Y - inset, FLOOR), V(mix(outerX, 0.02, t), Y, FLOOR)],
      ],
    ];
    for (const [inner, outer, row, straight] of sides) {
      const pages = [],
        blocks = [],
        rims = [],
        backs = [];
      row.forEach((p, i) => {
        const t = i / (row.length - 1),
          [bb, br] = straight(t);
        const ia = o && inner ? picture(along(o[inner], t)) : p,
          ra = o && outer ? picture(along(o[outer], t)) : p;
        pages.push({ a: p, b: p });
        blocks.push({ a: ia, b: bb });
        rims.push({ a: ra, b: br });
        backs.push({ a: ra, b: V(br.x, br.y, BACK) });
      });
      strip([pages, blocks], 0, !!(o && inner));
      strip([blocks, rims], 1, !!(o && inner));
      strip([rims, backs], 2, false);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("rest", new T.Float32BufferAttribute(rest, 3));
  geometry.setAttribute("kind", new T.Float32BufferAttribute(kind, 4));
  geometry.setIndex(index);
  const m = shade(
    mend +
      `uniform sampler2D map;uniform vec2 pixels;uniform mat4 origin;uniform vec4 frame;uniform vec2 centre;uniform float focal,open,dim,lit;
varying vec3 R;varying vec4 K;
void main(){
 vec4 q=origin*vec4(R,1.);vec2 px=centre+vec2(q.x,-q.y)*focal/(-q.z);vec2 w=(px-frame.xy)/frame.zw;
 vec3 print=whole(texture2D(map,vec2(w.x,1.-w.y)).rgb,w*pixels)*dim;
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));n*=n.z<0.?-1.:1.;
 float top=clamp(n.y,-1.,1.);
 float sheets=.5+.5*noise(vec2(K.w*46.,K.z*5.+K.x*31.));
 vec3 paper=vec3(.80,.70,.60)*(.56+.32*sheets)*(1.-.35*smoothstep(.55,1.,K.w))*(.78+.3*top);
 float cloth=.9+.2*noise(P.xy*420.);
 vec3 navy=vec3(.058,.105,.225)*cloth*(1.+.65*top);
 vec3 made=K.x<.9?paper:K.x<1.9?navy:navy*.62;
 made*=mix(vec3(.05,.07,.13),vec3(1.),lit);
 gl_FragColor=vec4(mix(made,print,K.y*(1.-open)),1.);}`,
    { map: plate, ...project, open: 0, dim: 1, lit: 0, mended: 1 },
  );
  m.vertexShader = `attribute vec3 rest;attribute vec4 kind;uniform float open;varying vec3 R,P,N;varying vec4 K;varying vec2 v;
void main(){v=vec2(0.);N=vec3(0.,0.,1.);R=rest;K=kind;vec4 p=modelMatrix*vec4(mix(rest,position,open),1.);P=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
  const o = mesh(root, geometry, m);
  o.frustumCulled = false;
  o.renderOrder = 1;
  return {
    mesh: o,
    set(open, dim, lit) {
      m.uniforms.open.value = open;
      m.uniforms.dim.value = dim;
      m.uniforms.lit.value = lit;
    },
  };
}
