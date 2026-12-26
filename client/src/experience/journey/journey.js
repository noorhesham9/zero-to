import { book, layoutFor } from "./book";
import { loadBook } from "./pages";
import { SPAN, STOPS, STREET } from "./route";
import { doors } from "./doors";
import { input } from "./input";
import { travel } from "./travel";
import { stage, track } from "./stage";
import { ending } from "./length";
import { universe } from "./hero";
import { compositionFor, loadMedia, loadRefs } from "./media";
import { disposeTree, smooth, view } from "./core";
import { QUALITY_TIERS } from "../quality/profiles";

// The opening journey: hero, living book, street and brand worlds. It draws
// with the application's one renderer and runs on its one motion clock. Every
// picture is a function of the native scroll, so it can stop or reverse
// anywhere.
const WORLDS = ["gym", "farm", "solarium", "interior"];

/** @param {{ scope: import("../resources/ResourceScope").ResourceScope, signal: AbortSignal, tier: () => number, redraw: () => void, eager?: boolean, onProgress?: (share: number) => void }} options */
export function createJourney({ scope, signal: parent, tier, redraw, eager = false, onProgress = () => {} }) {
  const controller = new AbortController(),
    { signal } = controller;
  const stop = () => controller.abort();
  if (parent.aborted) stop();
  else parent.addEventListener("abort", stop, { signal });
  scope.onDispose(stop, "listener");

  const span = ending === "hall" ? 1 : SPAN;
  // Reduced motion shows these places one after another, without the travel.
  const stills = ending === "hall" ? [0, 0.34, 0.63, 1] : [0, 0.34, ...Object.values(STOPS)];
  const stillAt = (p) => (stills.indexOf(p) + 0.5) / stills.length; // the middle of its share of the scroll
  const still = (u) => stills[Math.min(stills.length - 1, Math.floor(u * stills.length))];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const roomy = matchMedia("(hover:hover) and (min-width: 761px) and (min-aspect-ratio: 6/5)");

  let warming = null, // the new book's preparation, one step per frame
    media, hero, volume, pointer, boards, ride;
  let started = null,
    fresh = false, // a new book has to be compiled and uploaded
    dirty = true,
    live = false, // false while the entrance still covers the hero
    paused = false,
    menu = false,
    film = false,
    size = "",
    quality = tier(),
    phases = "";
  let p = 0, // lengths of the first opening
    t = 0,
    life = 0,
    px = 0,
    py = 0,
    lean = 0;

  const seconds = (at) => 8.1 * Math.min(at, STREET) + 13.5 * Math.max(0, at - STREET);
  const measure = () => {
    const host = stage.get()?.surface.ownerDocument.getElementById("scene-host");
    view.w = host?.clientWidth || window.innerWidth;
    view.h = host?.clientHeight || window.innerHeight;
    return view.w + "x" + view.h;
  };
  const clear = () => {
    warming = null;
    volume?.dispose();
    volume = undefined;
    if (hero) {
      hero.target.dispose();
      disposeTree(hero.root);
    }
    hero = undefined;
  };

  // The book's artwork loads behind the hero and never delays it. Each
  // composition (two-page spread, single page) has its own set.
  const editions = {};
  async function bind() {
    const aspect = view.w / view.h,
      layout = layoutFor(aspect);
    editions[layout] ||= loadBook(scope, QUALITY_TIERS[quality], signal, layout, ending);
    const art = await editions[layout];
    if (signal.aborted || aspect !== view.w / view.h) return;
    warming = null;
    volume?.dispose();
    volume = book(aspect, art, quality, ending);
    fresh = dirty = true;
    redraw();
  }
  async function compose() {
    const now = (size = measure());
    await loadRefs(media, scope, QUALITY_TIERS[quality], signal, compositionFor(view.w / view.h));
    if (signal.aborted || now !== size) return;
    const kept = hero?.ribbons.map((r) => r.phase);
    if (hero) pointer.reset();
    clear();
    hero = universe(media, view.w / view.h);
    kept?.forEach((phase, i) => hero.ribbons[i].shift(phase, hero.ribbons[i].base));
    dirty = true;
    redraw();
  }
  const failed = (what) => (error) => {
    if (!signal.aborted) console.error(what, error);
  };

  async function start() {
    const kind = (measure(), compositionFor(view.w / view.h));
    let got = 0;
    const count = () => onProgress(Math.min(1, ++got / 27));
    media = await loadMedia(scope, QUALITY_TIERS[quality], signal, count);
    await Promise.all([loadRefs(media, scope, QUALITY_TIERS[quality], signal, kind), document.fonts.load("100px Anton")]);
    signal.throwIfAborted();
    onProgress(1);
    while (!stage.get()) {
      await new Promise(requestAnimationFrame);
      signal.throwIfAborted();
    }
    const { surface, section } = stage.get();
    boards = doors(surface, signal, {
      book: () => volume,
      ready: () => live && ending !== "hall" && p > 1.3 && !volume?.within,
      jump: (i) => track.to(stillAt(STOPS[WORLDS[i]])),
      reduced,
    });
    ride = travel(signal, {
      reduced,
      time: (a, b) => (ending === "hall" ? 7.4 * Math.abs(b - a) : Math.abs(seconds(b * span) - seconds(a * span))),
      leave: () => (boards.now ? (boards.leave(), true) : false),
      cut: (on) => section.toggleAttribute("data-cut", on),
    });
    pointer = input(surface, signal, () => hero, () => live && !!hero && p < 0.002);
    p = span * track.u;
    await compose();
    if (!eager) return;
    // Arriving in the middle of the journey needs the book before the first picture.
    const bound = bind();
    if (p > 0.002) await bound;
    else bound.catch(failed("The book could not load"));
    signal.throwIfAborted();
  }

  // One step of the motion clock: read the scroll, move what moves, and ask
  // the renderer for a frame only when the picture changes.
  function tick(ms) {
    if (document.hidden || !hero || !live) return;
    const dt = Math.min(0.1, ms * 0.001);
    if (size !== measure()) {
      const at = p / span;
      compose().then(bind).catch(failed("The scene could not be resized"));
      track.to(at);
    }
    const still_ = paused || menu;
    if (!still_) ride.advance(dt);
    const seen = track.left > 0;
    const prev = p;
    p = span * track.u;
    if (p > 0 && prev === 0) pointer.reset();
    const motion = seen && !reduced.matches && !still_;
    const opened = seen && !still_ && boards.advance(dt);
    volume?.open?.(boards.now);
    if (opened) dirty = true;
    const alive = motion && !!volume?.alive(p),
      active = (motion && p < 0.2) || alive;
    if (quality !== tier()) {
      quality = tier();
      dirty = true;
    }
    const playing = active && p < 0.125 && quality < 2;
    if (playing !== film) {
      film = playing;
      if (film) media.film.play().catch(() => {});
      else media.film.pause();
    }
    const weight = 1 - smooth(0.105, 0.2, p);
    if (active) t += dt * weight;
    if (alive) life += dt;
    if (!pointer.dragging) {
      const m = motion && roomy.matches ? 1 : 0,
        k = 1 - Math.exp(-dt * 5);
      px += (pointer.x * m - px) * k;
      py += (pointer.y * m - py) * k;
    }
    hero.ribbons.forEach((r) => r.tick(motion ? dt * weight : dt, motion));
    // Still hero: a ribbon moved by hand or from the menu is drawn once.
    if (p < 0.2 && !motion) {
      const now = hero.ribbons.map((r) => r.phase).join();
      if (now !== phases || pointer.dragging) dirty = true;
      phases = now;
    } else phases = "";
    lean = motion ? 1 - smooth(0, 0.2, p) + (alive ? smooth(0.7, 0.86, p) : 0) : 0;
    if (seen && (p !== prev || dirty || fresh || warming || (active && (p < 0.2 || alive)))) redraw();
    dirty = false;
  }

  function draw(gl) {
    if (!hero || track.left <= 0) return;
    if (fresh) {
      fresh = false;
      warming = volume.prepare(gl, hero, quality);
    }
    if (warming) {
      if (warming.next().done) warming = null;
    }
    // Reduced motion: still compositions, with no travel between them.
    const state = reduced.matches ? still(p / span) : p;
    if (volume) volume.render(gl, hero, state, state < 0.5 ? t : life, quality, px * lean, py * lean);
    else hero.render(gl, null, t, 0, px * lean, py * lean, quality);
  }

  const onReduced = () => {
    dirty = true;
  };
  reduced.addEventListener("change", onReduced, { signal });
  scope.onDispose(clear);

  return {
    /** Loads the hero once and starts the rest behind it. Resolves when the first picture can be drawn. */
    start: () => (started ||= start()),
    get started() {
      return !!started;
    },
    tick,
    draw,
    /** The settled hero, drawn before the journey starts (null: to the canvas). */
    backdrop(gl, target) {
      if (hero) hero.render(gl, target, 0, 0, 0, 0, quality);
    },
    /** The entrance has ended: the scroll and the pointer now belong to the journey. */
    arrive() {
      if (live) return;
      live = dirty = true;
      if (!eager) bind().catch(failed("The book could not load"));
      redraw();
    },
    get place() {
      return p / span;
    },
    get p() {
      return p;
    },
    get inside() {
      return !!boards?.now;
    },
    get opened() {
      return !!volume;
    },
    get hero() {
      return hero;
    },
    get paused() {
      return paused;
    },
    set paused(on) {
      paused = on;
      dirty = true;
    },
    set menu(on) {
      menu = on;
    },
    home: () => ride?.go(0),
    manifesto: () => ride?.go(stops()[0]),
    /** On to the next place worth stopping at, and from the last one to the rest of the page. */
    next() {
      const at = track.u;
      if (at > 0.98 && !boards?.now) track.leave();
      else ride?.go(stops().find((s) => s > at + 0.012) ?? 1);
    },
    nudge(ribbon, sign) {
      hero?.ribbons[ribbon].nudge(sign);
      ride?.go(0);
    },
    /** From the street straight to it; from anywhere before, to its place on the way. */
    open(i) {
      if (p > 1.3 && !volume?.within && !reduced.matches) boards?.open(i);
      else track.to(reduced.matches ? stillAt(STOPS[WORLDS[i]]) : STOPS[WORLDS[i]] / span);
    },
  };
  function stops() {
    if (ending === "hall") return [1];
    return Object.values(STOPS).map((at) => (reduced.matches ? stillAt(at) : at / span));
  }
}
/** @typedef {ReturnType<typeof createJourney>} Journey */
