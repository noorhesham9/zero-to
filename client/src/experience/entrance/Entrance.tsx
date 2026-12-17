import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { sceneRegistry } from "../scenes/SceneRegistry";
import { rendererController } from "../rendering/rendererState";
import { directorSnapshotStore } from "../diagnostics/renderDiagnostics";
import { motionScheduler } from "../motion/gsapRuntime";
import { channel } from "./channel";
import { createProgress } from "./progress";
import { createArt } from "./creation";
import { end } from "./timing";
import { Hero } from "./Arrival";
import "./entrance.css";

if (!sceneRegistry.has("origin"))
  sceneRegistry.register({
    id: "origin",
    kind: "hero",
    label: "Origin Core / Hidden Identity",
    load: () => import("./scene"),
  });
const once = "zero-to:00a:seen";
function seen() {
  try {
    return sessionStorage.getItem(once) === "yes";
  } catch {
    return false;
  }
}
function remember() {
  try {
    sessionStorage.setItem(once, "yes");
  } catch {
    return;
  }
}
const travel = (x: number) => 0.065 * x + 0.29 * x ** 3 + 0.075 * x ** 5;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export default function Entrance({ fallback }: { fallback: ReactNode }) {
  const renderer = useSyncExternalStore(
    rendererController.subscribe,
    rendererController.getState,
  );
  const director = useSyncExternalStore(
    directorSnapshotStore.subscribe,
    directorSnapshotStore.get,
  );
  const take = useSyncExternalStore(channel.subscribe, channel.get);
  const [skip, setSkip] = useState(
    () => reduced.matches || seen() || !!location.hash || window.scrollY > 0,
  );
  const bypass = useRef(skip);
  const [time, setTime] = useState(0);
  const [error, setError] = useState(false);
  const [scrolled, setScrolled] = useState(window.scrollY > 10);
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const readout = useRef<HTMLDivElement>(null);
  const failed =
    error || renderer.status === "failed" || director?.failedId === "origin";
  const unavailable =
    failed ||
    renderer.status === "unsupported" ||
    renderer.status === "context-lost" ||
    renderer.status === "shutdown";
  const done = time >= end;
  function skipIntro() {
    bypass.current = true;
    setSkip(true);
    remember();
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !done) skipIntro();
    };
    const onMotion = () => {
      if (reduced.matches) skipIntro();
    };
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll);
    reduced.addEventListener("change", onMotion);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      reduced.removeEventListener("change", onMotion);
    };
  }, [done]);
  useEffect(() => {
    if (!take || !section.current || unavailable) return;
    const observer = new IntersectionObserver((entries) => {
      take.visible = entries[0].isIntersecting;
      if (take.visible) take.live.redraw();
    });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, [take, unavailable]);
  useEffect(() => {
    if (unavailable) {
      bypass.current = true;
      setTime(0);
      return;
    }
    if (!take) return;
    const advance = createProgress();
    let art: ReturnType<typeof createArt> | undefined;
    let elapsed = 0,
      distance = 0,
      prepared = false;
    const stop = motionScheduler.subscribeFrame((ms) => {
      if (document.hidden) return;
      try {
        if (take.failed) throw Error("Origin unavailable");
        const dt = Math.max(0, ms / 1000);
        const step = Math.min(0.05, dt);
        if (take.ready && bypass.current) {
          art = undefined;
          take.arrive();
        } else if (take.visual < 1) {
          const actual = take.ready
            ? 1
            : (22 +
                (take.font ? 5 : 0) +
                (take.pictures ? 6 : 0) +
                take.transfer() +
                (take.assembled ? 5 : 0)) /
              100;
          const prev = take.visual;
          const p = (take.visual = advance(actual, step));
          elapsed += step;
          distance +=
            step *
            (p > prev
              ? (travel(p) - travel(prev)) / (p - prev)
              : 0.065 + 0.87 * p * p + 0.375 * p ** 4);
          if (canvas.current && readout.current) {
            const node = readout.current;
            if (!art || (!prepared && take.pictures && take.font)) {
              art = createArt(canvas.current, take.pictures?.[0]);
              if (take.pictures && take.font) {
                art.prepare(take.pictures.slice(1));
                prepared = true;
              }
            }
            art.draw(
              p,
              elapsed,
              take.project,
              bypass.current,
              distance + 1.22 * p ** 3,
            );
            const n = String(Math.min(99, Math.floor(100 * p + 1e-8)));
            node.dataset.actual = String(actual);
            node.dataset.visual = String(p);
            node.setAttribute("aria-valuenow", n);
            node.firstElementChild!.textContent = n;
            node.style.color =
              !bypass.current && p > 0.907 ? "#10111d" : "#fff";
            node.style.opacity = String(
              bypass.current
                ? 1
                : Math.min(1, Math.max(0, (0.998 - p) / 0.035)),
            );
          }
          if (take.ready && p > 0.79) take.live.redraw();
          if (p < 1) return;
          art = undefined;
          take.releasePictures();
          remember();
        } else {
          take.film = Math.min(end, take.film + dt);
          take.live.redraw();
        }
        setTime(take.film);
        if (take.film === end) {
          remember();
          stop();
        }
      } catch (err) {
        console.error(err);
        stop();
        setError(true);
      }
    });
    return () => {
      art = undefined;
      stop();
    };
  }, [take, unavailable]);
  if (unavailable)
    return (
      <>
        {failed && (
          <div role="alert">
            The cinematic entrance could not load.{" "}
            <button onClick={() => location.reload()}>Retry</button>
          </div>
        )}
        {fallback}
      </>
    );
  return (
    <section
      ref={section}
      id="home"
      className="origin-window"
      data-scene-presentation="window"
      data-playing={!done}
      data-top={!scrolled}
      aria-label="ZERO-TO"
      onPointerMove={(e) => {
        if (!done || !take) return;
        const rect = e.currentTarget.getBoundingClientRect();
        take.live.x = (2 * (e.clientX - rect.left)) / rect.width - 1;
        take.live.y = 1 - (2 * (e.clientY - rect.top)) / rect.height;
      }}
      onPointerLeave={() => {
        if (take) take.live.x = take.live.y = 0;
      }}
    >
      {time === 0 && (
        <div className="origin-loading">
          <canvas ref={canvas} aria-hidden="true" />
          <div
            ref={readout}
            className="origin-percent"
            role="progressbar"
            aria-label="Loading"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
          >
            <span>0</span>
            <sup>%</sup>
          </div>
        </div>
      )}
      {!done && !skip && (
        <button className="origin-skip" onClick={skipIntro}>
          Skip Intro　↗
        </button>
      )}
      {take && time > 0 && (
        <Hero t={time} live={take.live} reduced={reduced.matches} />
      )}
    </section>
  );
}
