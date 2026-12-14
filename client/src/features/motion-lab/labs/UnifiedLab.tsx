import { useEffect, useRef, useState } from "react";
import { MotionScope, type MotionHandle } from "../../../experience/motion/MotionScope";
import { motionChannels } from "../../../experience/diagnostics/motionChannels";
import { registerLabApi } from "../motionDiagnostics";

// Lab A — unified motion (and, on /__motion-lab/dom, DOM-only motion with no canvas).
// One GSAP timeline drives ONE progress value; the DOM box (transform, opacity, CSS variable) and,
// when a renderer exists, the cube (position, scale, camera, material) consume it.

export function UnifiedLab({ domOnly }: { domOnly: boolean }) {
  const root = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    const progress = motionChannels.unified;
    progress.reset();
    const scope = new MotionScope(domOnly ? "lab:dom-only" : "lab:unified", { root: root.current });
    let handle: MotionHandle | null = null;
    const ensure = () => {
      if (!handle || handle.killed) {
        handle = scope.drive(progress, { from: 0, to: 1, duration: 1.2, paused: true, label: "unified", retain: true });
        void handle?.done.then((outcome) => setStatus(outcome));
      }
      return handle as MotionHandle;
    };
    const off = progress.subscribe((value) => {
      const element = box.current;
      if (!element) return;
      element.style.transform = `translateX(${(value * 100).toFixed(2)}%)`;
      element.style.opacity = (0.35 + value * 0.65).toFixed(3);
      element.style.setProperty("--p", value.toFixed(4));
      if (readout.current) readout.current.value = value.toFixed(3);
    }, { immediate: true });
    const api = {
      play: () => { ensure().play(); setStatus("playing"); },
      pause: () => { handle?.pause(); setStatus("paused"); },
      resume: () => { handle?.resume(); setStatus("playing"); },
      reverse: () => { ensure().reverse(); setStatus("reversing"); },
      seek: (value: number) => { ensure().seek(value); },
      cancel: () => { handle?.kill(); setStatus("killed"); },
      value: () => progress.value,
      isActive: () => Boolean(handle?.isActive()),
      domState: () => {
        const element = box.current as HTMLDivElement;
        return { transform: element.style.transform, opacity: element.style.opacity, cssVar: element.style.getPropertyValue("--p") };
      },
    };
    // Minimal, isolated Flip compatibility check (Phase 02.4): record a box's layout, move it to
    // another container, animate from the recorded state inside this lab's scope, then revert.
    const flipCheck = async () => {
      const { Flip } = await import("gsap/Flip");
      const { gsap } = await import("../../../experience/motion/gsapRuntime");
      gsap.registerPlugin(Flip);
      const host = root.current as HTMLElement;
      const left = document.createElement("div");
      const right = document.createElement("div");
      const item = document.createElement("div");
      left.style.cssText = "display:flex;justify-content:flex-start;height:24px";
      right.style.cssText = "display:flex;justify-content:flex-end;height:24px";
      item.style.cssText = "width:24px;height:24px;background:#C9FF38";
      left.append(item);
      host.append(left, right);
      const start = item.getBoundingClientRect().left;
      const state = Flip.getState(item);
      right.append(item);
      const end = item.getBoundingClientRect().left;
      let mid = start;
      const done = await new Promise<number>((resolve) => {
        scope.add(() =>
          Flip.from(state, {
            duration: 0.4,
            ease: "none",
            onUpdate() {
              mid = item.getBoundingClientRect().left;
            },
            onComplete: () => resolve(item.getBoundingClientRect().left),
          }),
        );
      });
      const inlineTransform = item.style.transform;
      left.remove();
      right.remove();
      return { start, end, mid, done, inlineTransform };
    };
    (api as Record<string, unknown>).flipCheck = flipCheck;
    const unregister = registerLabApi("unified", api);
    (root.current as HTMLElement & { __api?: typeof api }).__api = api;
    return () => {
      unregister();
      off();
      scope.dispose();
    };
  }, [domOnly]);

  const api = () => (root.current as (HTMLElement & { __api?: Record<string, (v?: number) => void> }) | null)?.__api;
  return (
    <section ref={root} className="motion-lab__panel" aria-labelledby="unified-title">
      <h2 id="unified-title">{domOnly ? "DOM-only motion (no canvas)" : "Unified DOM + 3D motion"}</h2>
      <div className="motion-lab__track">
        <div ref={box} className="motion-lab__box" data-testid="unified-box" />
      </div>
      <p>
        Progress <output ref={readout} data-testid="unified-progress">0.000</output> · status <span data-testid="unified-status">{status}</span>
      </p>
      <div className="motion-lab__buttons">
        <button type="button" onClick={() => api()?.play()}>Play</button>
        <button type="button" onClick={() => api()?.pause()}>Pause</button>
        <button type="button" onClick={() => api()?.resume()}>Resume</button>
        <button type="button" onClick={() => api()?.reverse()}>Reverse</button>
        {[0, 0.25, 0.5, 0.75, 1].map((value) => (
          <button key={value} type="button" onClick={() => api()?.seek(value)}>Seek {value}</button>
        ))}
        <button type="button" onClick={() => api()?.cancel()}>Cancel</button>
      </div>
    </section>
  );
}
