import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { sceneRegistry } from "../scenes/SceneRegistry";
import { rendererController } from "../rendering/rendererState";
import { directorSnapshotStore } from "../diagnostics/renderDiagnostics";
import { motionScheduler } from "../motion/gsapRuntime";
import { Hud } from "../journey/Hud";
import { journeyHeight } from "../journey/length";
import { stage, track } from "../journey/stage";
import { channel } from "./channel";
import { createProgress } from "./progress";
import { createArt } from "./creation";
import { reducedMotion, remember, skipsIntro } from "./intro";
import { end, pathAt } from "./timing";
import "./entrance.css";

if (!sceneRegistry.has("origin"))
  sceneRegistry.register({
    id: "origin",
    kind: "hero",
    label: "Opening: entrance and journey",
    load: () => import("./scene"),
  });
const travel = (x: number) => 0.065 * x + 0.29 * x ** 3 + 0.075 * x ** 5;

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
  const [skip, setSkip] = useState(skipsIntro);
  const bypass = useRef(skip);
  const [time, setTime] = useState(0);
  const [error, setError] = useState(false);
  const [past, setPast] = useState(false);
  const section = useRef<HTMLElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const readout = useRef<HTMLDivElement>(null);
  const failed =
    error || renderer.status === "failed" || director?.failedId === "origin";
  const unavailable =
    failed ||
    renderer.status === "unsupported" ||
    renderer.status === "shutdown";
  // A lost context comes back: keep the journey's length, so the place on the
  // page survives, and show the plain hero meanwhile.
  const lost = renderer.status === "context-lost";
  const away = unavailable || lost;
  const done = time >= end;
  function skipIntro() {
    bypass.current = true;
    setSkip(true);
    remember();
  }
  useLayoutEffect(() => {
    if (unavailable || !section.current || !surface.current) return;
    stage.set({ section: section.current, surface: surface.current });
    return () => stage.set(null);
  }, [unavailable]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !done) skipIntro();
    };
    const onMotion = () => {
      if (reducedMotion.matches) skipIntro();
    };
    window.addEventListener("keydown", onKey);
    reducedMotion.addEventListener("change", onMotion);
    return () => {
      window.removeEventListener("keydown", onKey);
      reducedMotion.removeEventListener("change", onMotion);
    };
  }, [done]);
  useEffect(() => {
    if (unavailable) return;
    // The site header takes over once the journey has almost left the screen.
    const onScroll = () => setPast(track.left < 0.15);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [unavailable]);
  useEffect(() => {
    if (away) {
      bypass.current = true;
      setTime(0);
      return;
    }
    if (!take) return;
    if (take.direct) bypass.current = true;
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
                (take.direct
                  ? 70 * take.hero
                  : (take.pictures ? 6 : 0) +
                    take.transfer() +
                    16 * take.hero +
                    (take.assembled ? 5 : 0))) /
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
          if (take.ready && p > 0.79) take.redraw();
          if (p < 1) return;
          art = undefined;
          take.releasePictures();
          remember();
        } else {
          take.film = Math.min(end, take.film + dt);
          take.redraw();
        }
        setTime(take.film);
        if (take.film === end) {
          take.journey.arrive();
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
  }, [take, away]);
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
  // The navigation settles in with the end of the film.
  const appear = Math.min(1, Math.max(0, (pathAt(time) - 5.18) / 1.17));
  return (
    <section
      ref={section}
      id={lost ? undefined : "home"}
      className="origin-window"
      style={{ height: journeyHeight }}
      data-scene-presentation="window"
      data-playing={!done && !skip}
      data-arrived={done}
      data-place={past || lost ? "page" : "journey"}
      aria-label="ZERO-TO"
    >
      <div ref={surface} className="origin-surface">
        {lost ? (
          fallback
        ) : (
          <>
            <h1 className="visually-hidden" tabIndex={-1}>
              ZERO-TO · The Creative Dimension
            </h1>
            <p className="visually-hidden">Everything starts at zero.</p>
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
            <Hud
              journey={take?.journey}
              opacity={time ? appear : 0}
              inert={!done || past}
            />
          </>
        )}
      </div>
    </section>
  );
}
