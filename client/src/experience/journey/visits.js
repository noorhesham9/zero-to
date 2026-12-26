import * as T from "three";
import { smooth, clamp, mix, PI } from "./core";

// Going into the four billboards. Every one has its own way in; the way out is
// the same road backwards, a little quicker, and then its light goes off.
// Keys are in the board's own metres: eye, what it looks at, then half the
// height the lens takes in and the least half-width it must keep. The camera
// never steps back on its way in: every key is nearer than the one before it.
const WAYS = [
  // through the red door, into the dark
  [
    [0, 1.0, -15, 2.7, 0.35, 0, 3.15, 0.34, 0.5],
    [0.3, 2.9, -8.4, 2.35, 3.3, 0, 2.75, 0.36, 0.4],
    [0.55, 3.85, -2.6, 2.05, 3.9, 8, 2.35, 0.42, 0.36],
    [0.78, 3.9, 1.7, 1.95, 3.9, 13, 2.45, 0.5, 0.42],
    [1, 3.9, 4.6, 4.15, 3.9, 14.5, 2.85, 0.5, 0.44],
    [1.12, 3.9, 5.3, 4.3, 3.9, 14.9, 2.9, 0.5, 0.44],
  ],
  // over the fence, and night turns to day
  [
    [0, -0.3, -15.2, 3.1, 0, 0, 2.95, 0.445, 0.57],
    [0.3, 0, -12.5, 3.0, 0, 0, 2.95, 0.4, 0.5],
    [0.54, 0.3, -3.6, 3.15, 0.1, 9, 1.9, 0.42, 0.4],
    [0.74, 0.1, 1.0, 2.35, 0.1, 14, 0.5, 0.46, 0.42],
    [1, -0.4, 6.2, -0.2, 0.0, 20, 0.1, 0.42, 0.42],
    [1.12, -0.45, 7.1, -0.5, 0.1, 21, 0.1, 0.42, 0.42],
  ],
  // the lamps go out, the bag opens, down into it
  [
    [0, -0.1, -16.7, 2.5, 0.5, 0, 1.7, 0.45, 0.58],
    [0.24, 0.4, -15.2, 2.9, 1.2, 0, 2.0, 0.38, 0.46],
    [0.34, 1.7, -9.6, 3.6, 2.4, -1, 2.5, 0.35, 0.36],
    [0.46, 2.9, -5.9, 5.6, 3, -1.0, 2.6, 0.38, 0.34],
    [0.6, 3, -2.7, 5.5, 3, -0.7, 0.2, 0.42, 0.36],
    [0.72, 3, -1.35, 2.5, 3, 0.5, -5.2, 0.5, 0.44],
    [0.85, 3, -0.7, -2.4, 3, 3.6, -7.4, 0.52, 0.46],
    [1, 3.02, -0.1, -6.2, 3.08, 9.5, -6.05, 0.47, 0.57],
    [1.12, 3.03, 0.5, -6.35, 3.1, 9.5, -6.05, 0.465, 0.56],
  ],
  // in through BEFORE, and the room is finished on the way
  [
    [0, -0.7, -15.5, 2.6, 0.1, 0, 2.7, 0.36, 0.53],
    [0.28, -2.4, -8.6, 2.15, -2.2, 0, 2.5, 0.37, 0.4],
    [0.5, -3.0, -2.5, 1.95, -2.6, 9, 2.4, 0.44, 0.38],
    [0.68, -2.85, 0.6, 2.05, -1.5, 9.4, 2.5, 0.5, 0.46],
    [1, -1.3, 1.45, 1.95, -0.92, 9.4, 2.62, 0.5, 0.52],
    [1.12, -1.15, 1.75, 1.93, -0.92, 9.4, 2.62, 0.49, 0.52],
  ],
];
// Where, on the way in, the eye passes the opening (y, or z for the bag).
const PASS = [(e) => e.y > -0.12, (e) => e.y > -0.05, (e) => e.z < 2.6 && e.y > -4, () => false];

function way(keys) {
  const n = keys.length,
    dims = keys[0].length - 1;
  const slope = keys.map((k, i) =>
    Array.from({ length: dims }, (_, d) => {
      if (!i) return 0;
      if (i === n - 1) return (k[d + 1] - keys[i - 1][d + 1]) / (k[0] - keys[i - 1][0]);
      const a = keys[i - 1],
        b = keys[i + 1],
        l = (k[d + 1] - a[d + 1]) / (k[0] - a[0]),
        r = (b[d + 1] - k[d + 1]) / (b[0] - k[0]);
      // never overshoot a key: the eye must keep clear of frames and edges
      return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
    }),
  );
  return (u) => {
    const x = Math.min(keys[n - 1][0], Math.max(0, u));
    let i = 0;
    while (i < n - 2 && x > keys[i + 1][0]) i++;
    const a = keys[i],
      b = keys[i + 1],
      w = b[0] - a[0],
      t = (x - a[0]) / w,
      t2 = t * t,
      t3 = t2 * t;
    return Array.from(
      { length: dims },
      (_, d) =>
        a[d + 1] * (2 * t3 - 3 * t2 + 1) +
        slope[i][d] * w * (t3 - 2 * t2 + t) +
        b[d + 1] * (3 * t2 - 2 * t3) +
        slope[i + 1][d] * w * (t3 - t2),
    );
  };
}
const roads = WAYS.map(way);

export const VISIT = 0.64; // scroll that one billboard takes
export const HOLD = 0.05; // rest at the end of the street before the first
export const HOME = 0.24; // back to the whole street after the last
export const TOUR = HOLD + 4 * VISIT + HOME;
export const INSIDE = 0.8; // part of a visit where its world is seen best

const flicker = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.2 ? 0.75 : x < 0.32 ? 0.18 : x < 0.5 ? 0.62 : x < 0.6 ? 0.1 : mix(0.5, 1, (x - 0.6) / 0.4));

// From one stand to another across the street: the eye takes a curve through
// the middle of the road while the head turns a little ahead of it.
const LENS = new T.Vector3(0, 0, 1);
const eyeOf = (f) => f.t.clone().addScaledVector(LENS.clone().applyQuaternion(f.q), f.d);
export function across(a, b, k, bend, open = 0) {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const e = smooth(0, 1, k),
    from = eyeOf(a),
    to = eyeOf(b),
    q = a.q.clone().slerp(b.q, smooth(0, 0.75, k)),
    d = Math.exp(mix(Math.log(a.d), Math.log(b.d), e)),
    lens = mix(a.h / a.d, b.h / b.d, e) * (1 + open * Math.sin(PI * k)),
    l = 1 - e;
  const eye = bend
    ? from.multiplyScalar(l * l).addScaledVector(bend, 2 * l * e).addScaledVector(to, e * e)
    : from.lerp(to, e);
  return { t: eye.addScaledVector(LENS.clone().applyQuaternion(q), -d), q, d, h: d * lens, sx: mix(a.sx, b.sx, e), sy: mix(a.sy, b.sy, e) };
}

export function visits({ town, frames, aspect, end, lampCount }) {
  const up = new T.Vector3(0, 1, 0),
    tall = aspect < 1;
  const world = (i, a, o) => town.point(...new T.Vector3(a[o], a[o + 1], a[o + 2]).applyMatrix4(frames[i]).toArray());
  function stand(i, u) {
    const k = roads[i](u),
      eye = world(i, k, 0),
      aim = world(i, k, 3),
      d = eye.distanceTo(aim);
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye, aim, up));
    const tan = Math.max(k[6], k[7] / aspect),
      shift = tall ? 0 : 0.05 * (1 - smooth(0.2, 0.5, u));
    return { frame: { t: aim, q, d, h: 2 * tan * d, sx: -shift, sy: 0 }, eye: { x: k[0], y: k[1], z: k[2] }, passed: PASS[i]({ x: k[0], y: k[1], z: k[2] }) };
  }
  const front = [0, 1, 2, 3].map((i) => stand(i, 0).frame);
  // The middle of the road that each crossing bends through, in metres.
  const road = (i) => {
    const a = new T.Vector3().setFromMatrixPosition(frames[i - 1]),
      b = new T.Vector3().setFromMatrixPosition(frames[i]);
    return town.point(0, Math.min(a.y, b.y) - 12.6, (a.z + b.z) / 2 - 1.5);
  };
  // What each board does at u on its way in; s is the scroll within the visit.
  function show(i, u, light) {
    const st = { active: i, u, light };
    if (i === 0) Object.assign(st, { door: smooth(0.1, 0.44, u), gym: mix(-4, 23, smooth(0.42, 0.98, u)) });
    if (i === 1) Object.assign(st, { far: u >= 0.02 ? 1 : 0, day: 3 + 12 * smooth(0.02, 0.24, u) + 56 * Math.pow(smooth(0.18, 0.4, u), 2), near: smooth(0.04, 0.46, u) });
    if (i === 2)
      Object.assign(st, {
        dim: Array.from({ length: lampCount }, (_, k) => {
          const order = (k * 3 + 2) % lampCount; // not one after its neighbour, but around the bag
          return order === lampCount - 1 ? 1 : 1 - flicker((u - 0.05 - 0.055 * order) / 0.05);
        }),
        lid: smooth(0.34, 0.6, u),
        hall: mix(0.25, 1, smooth(0.4, 0.8, u)),
      });
    if (i === 3) Object.assign(st, { build: clamp((u - 0.44) / 0.54), glow: smooth(0.58, 0.92, u) });
    return st;
  }
  const visitAt = (i, s) => {
    // in with a slow start and a slow end, a moment to look, and out
    const go = clamp((s - 0.26) / 0.49),
      inn = mix(go, go * go * (3 - 2 * go), 0.62),
      look = 0.12 * smooth(0.74, 0.86, s),
      back = smooth(0.84, 1, s);
    return s < 0.84 ? inn + look : 1.12 * (1 - back);
  };
  return {
    front,
    stand,
    show,
    // p counted from the end of the street
    at(p) {
      const x = (p - HOLD) / VISIT,
        i = Math.min(3, Math.max(0, Math.floor(x))),
        s = x - i;
      const lights = [0, 1, 2, 3].map((k) => 1 - flicker((x - k - 0.955) / 0.04));
      if (x <= 0) return { frame: end, lights, state: null };
      if (x >= 4) {
        const k = smooth(4.02, 4 + (HOME / VISIT) * 0.92, x);
        return { frame: across(front[3], end, k), lights, state: k < 0.2 ? show(3, 0, 1) : null };
      }
      const u = visitAt(i, s),
        here = stand(i, u);
      if (s < 0.26) {
        const k = clamp((s - 0.005) / 0.255);
        const f = across(i ? front[i - 1] : end, here.frame, k, i ? road(i) : null, i ? 0.05 : 0);
        return { frame: f, lights, state: show(i, 0, 1) };
      }
      return { frame: here.frame, passed: here.passed, eye: here.eye, lights, state: show(i, u, 1), near: { near: mix(0.05, 0.007, smooth(0.05, 0.4, u)) } };
    },
    // One billboard opened by hand from wherever the camera stands:
    // v goes from there (0) to well inside (1), and back.
    open(i, v, base) {
      const WALK = 0.36,
        lights = [...(base.lights || [1, 1, 1, 1])];
      lights[i] = Math.max(lights[i], flicker((v - 0.03) / 0.12));
      if (v < WALK) return { frame: across(base.frame, front[i], v / WALK, null, 0.1), passed: false, eye: null, near: null, lights, state: show(i, 0, 1) };
      const k = (v - WALK) / (1 - WALK),
        u = 1.08 * mix(k, k * k * (3 - 2 * k), 0.7),
        here = stand(i, u);
      return { frame: here.frame, passed: here.passed, eye: here.eye, lights, state: show(i, u, 1), near: { near: mix(0.05, 0.007, smooth(0.05, 0.4, u)) } };
    },
  };
}
