import * as T from "three";
import { view } from "./core";
export function input(canvas, signal, get, enabled) {
  const ray = new T.Raycaster(),
    mouse = new T.Vector2();
  let drag = null,
    x = 0,
    y = 0;
  function pick(a, b) {
    const { root, cam, ribbons } = get();
    mouse.set((2 * a) / view.w - 1, 1 - (2 * b) / view.h);
    ray.setFromCamera(mouse, cam);
    const hit = ray.intersectObjects(root.children, true).find((i) => ribbons.some((r) => r.o === i.object) || !i.object.material.transparent);
    const ribbon = ribbons.find((r) => r.o === hit?.object);
    return ribbon && { ribbon, u: hit.uv.x };
  }
  const hit = (a, b) => pick(a, b)?.ribbon;
  function over(r) {
    for (const item of get().ribbons) item.over = item === r;
    canvas.style.cursor = drag ? "grabbing" : r ? "grab" : "";
  }
  function end(e, cancel = false) {
    if (!drag || (e && drag.id !== e.pointerId)) return;
    const { r, id, time, v } = drag;
    drag = null;
    r.release(cancel ? 0 : v * Math.exp(-Math.max(0, e.timeStamp - time - 40) * 0.022));
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    over(!cancel && e.pointerType === "mouse" ? hit(e.clientX, e.clientY) : null);
  }
  const reset = () => {
    end(null, true);
    over();
    x = y = 0;
  };
  const on = (key, fn) => canvas.addEventListener(key, fn, { signal });
  on("pointerdown", (e) => {
    // The menu and its buttons live inside the surface; only its bare picture is the scene.
    if (e.target !== canvas || !enabled() || drag || e.button !== 0 || !e.isPrimary) return;
    const picked = pick(e.clientX, e.clientY);
    if (!picked) return;
    const { ribbon: r, u } = picked;
    // Estimate local pixels per panel at the grab point, including the
    // negative tangent where the foreground ribbon loops behind the mark.
    const geo = r.o.geometry;
    const segments = geo.parameters.widthSegments;
    const i = Math.round(u * segments);
    const lo = Math.max(0, i - 3),
      hi = Math.min(segments, i + 3);
    const projected = (j) =>
      new T.Vector3()
        .fromBufferAttribute(geo.attributes.position, j)
        .applyMatrix4(r.o.matrixWorld)
        .project(get().cam).x;
    const slope =
      ((projected(hi) - projected(lo)) * view.w * 0.5 * segments) /
      (hi - lo) /
      r.o.material.uniforms.panels.value;
    const pitch =
      (Math.sign(slope) || 1) * Math.max(Math.abs(slope), 0.07 * Math.min(view.w, view.h));
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, time: e.timeStamp, r, pitch, v: 0 };
    r.grab();
    over(r);
  });
  on("pointermove", (e) => {
    if (!enabled()) return;
    if (drag) {
      if (e.pointerId !== drag.id) return;
      const a = drag;
      const delta = (e.clientX - a.x) / a.pitch;
      const ms = Math.max(1, e.timeStamp - a.time);
      a.v += ((delta * 1000) / ms - a.v) * (1 - Math.exp(-ms / 28));
      a.r.shift(delta, a.v);
      a.time = e.timeStamp;
      a.x = e.clientX;
    } else if (e.pointerType === "mouse" && e.target === canvas) {
      x = (e.clientX / view.w) * 2 - 1;
      y = 1 - (e.clientY / view.h) * 2;
      over(hit(e.clientX, e.clientY));
    }
  });
  on("pointerup", (e) => end(e));
  on("pointercancel", (e) => end(e, true));
  on("lostpointercapture", (e) => end(e, true));
  on("pointerleave", () => {
    if (!drag) reset();
  });
  window.addEventListener("blur", reset, { signal });
  return {
    hit,
    reset,
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get dragging() {
      return !!drag;
    },
  };
}
