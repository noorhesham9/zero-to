import * as T from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import logo from "../entrance/mark.svg?raw";
import { mesh, metal, shade, surface } from "./core";
import { studio } from "./studio";

const path = new DOMParser().parseFromString(logo, "image/svg+xml").querySelector("path").getAttribute("d");
const contours = new SVGLoader().parse(
  '<svg xmlns="http://www.w3.org/2000/svg"><path d="' + path + '"/></svg>',
).paths[0].subPaths;
const loops = contours.map((p) =>
  p.getPoints(28).map((v) => new T.Vector2((v.x - 420.945) / 1003.4, (559.88 - v.y) / 1003.4)),
);
// The Illustrator export closes some paths within hundredths of a source
// unit. Weld those last samples before generating bevel miters.
for (const pts of loops) {
  while (pts.length > 2 && pts[0].distanceTo(pts.at(-1)) < 0.00005) pts.pop();
  pts.push(pts[0].clone());
}
export function monument(root, h, cy) {
  const pivot = new T.Group();
  root.add(pivot);
  pivot.position.y = cy;
  pivot.scale.setScalar(h);
  pivot.rotation.y = -0.155;
  const shape = new T.Shape(loops[0]);
  shape.holes = loops.slice(1).map((p) => new T.Path(p));
  const cobalt = metal(1),
    gold = metal(2);
  const shell = mesh(
    pivot,
    new T.ExtrudeGeometry(shape, {
      depth: 0.188,
      bevelSegments: 6,
      bevelThickness: 0.028,
      bevelSize: 0.011,
      bevelOffset: -0.011,
      curveSegments: 24,
    }),
    cobalt,
    0,
    0,
    -0.118,
  );
  for (const [i, pts] of loops.entries()) {
    if (i) {
      const wall = surface(pts.length - 1, 1, (u, v) => {
        const k = Math.round(u * (pts.length - 1)),
          p = pts[k];
        const a = pts[(k + 1) % (pts.length - 1)].clone().sub(p).normalize();
        const d = Math.sign(T.ShapeUtils.area(pts)) * 0.0008;
        return [p.x - a.y * d, p.y + a.x * d, -0.114 + v * 0.174];
      });
      mesh(pivot, wall, gold);
    }
    for (const j of [-0.115, 0.094]) {
      const curve = new T.CatmullRomCurve3(
        pts.slice(0, -1).map((v) => new T.Vector3(v.x, v.y, j)),
        true,
      );
      const wire = new T.TubeGeometry(curve, 260, 0.0039, 6, true);
      const rim = shade(
        `uniform vec3 tone;void main(){gl_FragColor=vec4(tone*(.29+1.25*pow(.5+.5*sin(P.x*2.+P.y*2.5),3.)),1.);}`,
        { tone: new T.Vector3(...(i ? [1, 0.57, 0.26] : [0.14, 0.55, 1])) },
      );
      mesh(pivot, wire, rim);
    }
  }
  return { pivot, shell, shape };
}
export function universe(media, aspect) {
  return studio(media, aspect, monument);
}
