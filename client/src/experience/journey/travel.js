import { track } from "./stage";

// The Scroll button, the menu and the logo offer a single uninterrupted take.
// Native scrolling remains the timeline, and any manual gesture immediately
// hands it back.
export function travel(signal, { reduced, time, leave, cut }) {
  let ride, timer;
  const cancel = () => {
    ride = undefined;
  };
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"])
    window.addEventListener(type, cancel, { signal, passive: true });
  signal.addEventListener("abort", () => {
    cancel();
    clearTimeout(timer);
    cut(false);
  });
  return {
    go(y) {
      if (leave()) return;
      const start = track.u;
      // A long way back is not a ride through everything again.
      if (!reduced.matches && start - y > 0.3) {
        cancel();
        cut(true);
        clearTimeout(timer);
        timer = setTimeout(() => {
          track.to(y);
          requestAnimationFrame(() => requestAnimationFrame(() => cut(false)));
        }, 420);
      } else if (reduced.matches || Math.abs(y - start) < 0.005) {
        cancel();
        track.to(y);
      } else ride = { start, y, elapsed: 0, duration: Math.max(0.65, time(start, y) * (y ? 1 : 0.75)) };
    },
    advance(dt) {
      if (!ride) return;
      ride.elapsed += dt;
      const u = reduced.matches ? 1 : Math.min(1, ride.elapsed / ride.duration);
      // Ease only at the ends to preserve the time spent on the page curl.
      const ramp = 0.15,
        x = Math.min(u, 1 - u),
        s = (x < ramp ? (x * x) / (2 * ramp) : x - ramp / 2) / (1 - ramp);
      track.to(ride.start + (ride.y - ride.start) * (u < 0.5 ? s : 1 - s));
      if (u === 1) cancel();
    },
  };
}
