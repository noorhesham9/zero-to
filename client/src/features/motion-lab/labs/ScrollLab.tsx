import { useEffect, useRef } from "react";
import { MotionScope } from "../../../experience/motion/MotionScope";
import { bindScrollProgress } from "../../../experience/motion/scroll";
import { motionChannels } from "../../../experience/diagnostics/motionChannels";
import { registerLabApi } from "../motionDiagnostics";

// Lab B — native scroll. Ordinary content, then ONE selectively pinned section whose scroll
// progress (ScrollTrigger, scrubbed, native scrolling) drives DOM typography and the cube's rotation,
// then ordinary content again. With reduced motion nothing is pinned and the final state is shown.

export function ScrollLab({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const pinned = useRef<HTMLElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const readout = useRef<HTMLOutputElement>(null);

  useEffect(() => {
    const progress = motionChannels.scroll;
    progress.reset();
    const scope = new MotionScope("lab:scroll", { root: root.current });
    const directions: number[] = [];
    const off = progress.subscribe((value, direction) => {
      if (line.current) line.current.style.transform = `translateX(${((value - 0.5) * 60).toFixed(2)}vw)`;
      if (readout.current) readout.current.value = value.toFixed(3);
      if (directions.at(-1) !== direction) directions.push(direction);
      if (directions.length > 50) directions.shift();
    }, { immediate: true });
    const handle = bindScrollProgress(scope, {
      trigger: pinned.current as HTMLElement,
      progress,
      start: "top top",
      end: "+=150%",
      pin: true,
      scrub: true,
      reducedMotion,
    });
    const unregister = registerLabApi("scroll", {
      value: () => progress.value,
      direction: () => progress.direction,
      directions: () => directions.slice(),
      trigger: () => (handle.trigger ? { start: handle.trigger.start, end: handle.trigger.end, isActive: handle.trigger.isActive } : null),
      refresh: () => handle.refresh(),
      lineTransform: () => line.current?.style.transform ?? "",
    });
    return () => {
      unregister();
      off();
      scope.dispose({ revert: true }); // removes the ScrollTrigger, its pin spacer and inline styles
    };
  }, [reducedMotion]);

  return (
    <div ref={root} className="motion-lab__scroll">
      <section className="motion-lab__panel motion-lab__tall" aria-labelledby="scroll-intro">
        <h2 id="scroll-intro">Native scroll</h2>
        <p>Scroll down normally. The next section pins while its progress runs, then the page continues.</p>
        <p><a href="#after-pin">Skip to the content after the pinned section</a></p>
      </section>
      <section ref={pinned} className="motion-lab__pinned" data-scene-presentation="window" data-testid="pinned-section" aria-labelledby="pinned-title">
        <h2 id="pinned-title">Pinned section</h2>
        <p ref={line} className="motion-lab__line" data-testid="scroll-line">Scroll-linked typography</p>
        <p>Scroll progress <output ref={readout} data-testid="scroll-progress">0.000</output></p>
      </section>
      <section id="after-pin" className="motion-lab__panel motion-lab__tall" aria-labelledby="after-title">
        <h2 id="after-title">After the pinned section</h2>
        <p>Ordinary document content continues here.</p>
      </section>
    </div>
  );
}
