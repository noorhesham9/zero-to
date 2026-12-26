import * as T from "three";
import { smooth, clamp, mix } from "./core";
import { visits, TOUR, VISIT, HOLD, INSIDE } from "./visits";

// The camera's way out of the book: one unbroken pull-back from the open
// spread to the billboard it hangs on, and on to the end of the street.
// Places on the scroll are counted in lengths of the first opening, so
// everything up to the turned page (0.6) keeps its timing.
export const STREET = 1.36; // the whole street, before the first billboard is entered
export const SPAN = STREET + TOUR;
export const STOPS = {
  page: 0.62,
  billboard: 0.925,
  street: STREET,
  gym: STREET + HOLD + INSIDE * VISIT,
  farm: STREET + HOLD + (1 + INSIDE) * VISIT,
  solarium: STREET + HOLD + (2 + INSIDE) * VISIT,
  interior: STREET + HOLD + (3 + INSIDE) * VISIT,
  end: SPAN,
};
const LOOK = { x: 6.1, y: 32.5 }; // the approved line of sight, in metres

export function between(a, b, k) {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const log = (p, q) => Math.exp(mix(Math.log(p), Math.log(q), k));
  return {
    t: a.t.clone().lerp(b.t, k),
    q: a.q.clone().slerp(b.q, k),
    d: log(a.d, b.d),
    h: log(a.h, b.h),
    sx: mix(a.sx, b.sx, k),
    sy: mix(a.sy, b.sy, k),
  };
}
const nearer = (a, k) => ({ ...a, d: a.d * k, h: a.h * k });

export function stations(info, town, rest, aspect) {
  const metres = town.metres,
    tall = aspect < 1;
  // A camera d metres from a point, seeing h metres of height at that
  // distance. rise lifts the picture without tilting the verticals, shift
  // moves it clear of the menu rail.
  function shot({ at, look, d, h, rise, shift = 0 }) {
    const l = Math.hypot(look.x, look.y),
      f = new T.Vector3(look.x / l, 0, -look.y / l);
    const q = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().lookAt(new T.Vector3(), f, new T.Vector3(0, 1, 0)),
    );
    return { t: town.point(...at), q, d: d * metres, h: h * metres, sx: -shift, sy: rise };
  }
  const V = info.views || {
    front: { at: [-0.3, -0.5, 10.1], look: { x: 1.5, y: 14 }, d: 15.5, h: 10.6, rise: 0, shift: 0.055 },
    ad: { at: [-0.1, 0, 3.1], look: LOOK, d: 33.07, h: 20.93, wide: 30.5, rise: 0.59, shift: 0.07 },
    street: { at: [0, 0, 4.6], look: LOOK, d: 105, h: 80.4, wide: 143, rise: 0.24, shift: 0.045 },
  };
  // Narrower windows keep the whole width and gain height instead, and the
  // menu rail takes a larger share of them.
  const fit = (v) => {
    const h = Math.max(v.h, (v.wide || 0) / aspect);
    return shot({ ...v, h, rise: v.rise * (v.h / h), shift: (v.shift || 0) * Math.max(1, 1.6 / aspect) });
  };
  const front = fit(V.front),
    ad = fit(V.ad),
    end = fit(V.street);
  const tour = visits({ town, frames: town.frames, aspect, end, lampCount: town.lampCount });
  // open: a billboard opened by hand, { i, v }
  function at(p, open) {
    const base = along(p);
    return open ? { ...base, ...tour.open(open.i, open.v, base) } : base;
  }
  function along(p) {
    if (p > STREET) {
      const now = tour.at(p - STREET);
      return {
        ...now,
        table: 0,
        open: 1,
        night: 1,
        lamps: [1, 1, 1, 1, 1, 1],
        flood: 1,
        lit: 1,
        reach: end.d / metres,
        tall,
      };
    }
    const swing = smooth(0.625, 0.8, p),
      leave = smooth(0.69, 0.89, p),
      x = clamp((p - 0.945) / (1.3 - 0.945)),
      away = smooth(0, 1, 1 - Math.pow(1 - x, 1.3));
    // The two stops are never quite still: the camera keeps breathing out.
    const first = nearer(ad, mix(0.94, 1, smooth(0.8, 1, p))),
      last = nearer(end, mix(0.965, 1, smooth(1.2, STREET, p)));
    const frame = between(between(between(rest, front, swing), first, leave), last, away);
    const lamps = [0, 1, 2, 3, 4, 5].map((i) => (p - 0.762 - 0.0165 * i) / 0.032);
    return {
      frame,
      table: 1 - smooth(0.645, 0.735, p),
      open: smooth(0.665, 0.79, p),
      night: smooth(0.65, 0.78, p),
      lamps,
      flood: (p - 0.866) / 0.03,
      lit: lamps.reduce((a, v) => a + smooth(0.3, 1, v), 0) / 6,
      reach: frame.d / metres,
      tall,
    };
  }
  return Object.assign(at, { tour, end });
}
