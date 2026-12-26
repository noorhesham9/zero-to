import { clamp } from "./core";

// A billboard in the street can be opened by hand, also after its light has
// gone off. The scroll stays where it is; any wish to go on (wheel, swipe,
// key, click) first brings the camera back out to the same place.
export function doors(canvas, signal, { book, ready, jump, reduced }) {
  let now = null, // { i, v } while a billboard is open
    leaving = false;
  const IN = 7.4,
    OUT = 3.6;
  const open = (i) => {
    if (i < 0) return;
    if (reduced.matches) return jump(i);
    if (now || !ready()) return;
    now = { i, v: 0 };
    leaving = false;
    canvas.style.cursor = "";
  };
  const leave = () => {
    if (now) leaving = true;
  };
  const at = (e) => (ready() && !now ? (book()?.pick?.(e.clientX, e.clientY) ?? -1) : -1);
  let from = null;
  canvas.addEventListener("pointerdown", (e) => (from = e.target === canvas && e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null), { signal });
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8) return;
      if (now) leave();
      else open(at(e));
    },
    { signal },
  );
  let hand = false;
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse" || e.target !== canvas) return;
      const over = at(e) >= 0;
      if (over === hand) return;
      hand = over;
      canvas.style.cursor = over ? "pointer" : "";
    },
    { signal },
  );
  const hold = (e) => {
    if (!now) return;
    if (e.type === "keydown" && !["Escape", " ", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(e.key)) return;
    if (e.cancelable) e.preventDefault();
    leave();
  };
  for (const type of ["wheel", "touchmove", "keydown"]) window.addEventListener(type, hold, { signal, passive: false });
  return {
    open,
    leave,
    close() {
      now = null;
    },
    get now() {
      return now;
    },
    // true while there is something to draw
    advance(dt) {
      if (!now) return false;
      now.v = clamp(now.v + (leaving ? -dt / OUT : dt / IN));
      if (leaving && now.v === 0) now = null;
      return true;
    },
  };
}
