import { useEffect, useRef } from "react";
import { MotionScope } from "../../../experience/motion/MotionScope";
import { createTechnicalTransitionDriver } from "../../../experience/motion/transitionDriver";
import { motionEvents } from "../../../experience/motion/events";
import { onRenderBridge } from "../../../experience/rendering/renderBridge";
import { motionChannels } from "../../../experience/diagnostics/motionChannels";
import { registerLabApi } from "../motionDiagnostics";

// Lab E (part 1) — technical transitions through the REAL Scene Director. While this lab is mounted
// it installs a transition driver; navigating between transition-a/b/c requests scenes A/B/C and
// the director runs out → commit → in. A newer navigation aborts the older transition (latest wins).
// The veil is a TECHNICAL consumer of the transition progress, not a cinematic transition family.

export function TransitionLab({ reducedMotion }: { reducedMotion: boolean }) {
  const veil = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const progress = motionChannels.transition;
    progress.reset();
    const scope = new MotionScope("lab:transition");
    const driver = createTechnicalTransitionDriver({ scope, progress, events: motionEvents, reducedMotion: () => reducedMotion });
    const offVeil = progress.subscribe((value) => {
      if (veil.current) veil.current.style.opacity = (1 - Math.abs(value * 2 - 1)).toFixed(3);
    }, { immediate: true });
    let installedOn: { setTransitionDriver(driver: unknown): void } | null = null;
    const offBridge = onRenderBridge((bridge) => {
      installedOn?.setTransitionDriver(null);
      installedOn = bridge?.director ?? null;
      bridge?.director.setTransitionDriver(driver);
    });
    const unregister = registerLabApi("transition", { value: () => progress.value, onProgress: (listener: () => void) => progress.subscribe(listener), veilOpacity: () => veil.current?.style.opacity ?? "" });
    return () => {
      unregister();
      offBridge();
      installedOn?.setTransitionDriver(null);
      offVeil();
      scope.dispose();
    };
  }, [reducedMotion]);
  return (
    <section className="motion-lab__panel" aria-labelledby="transition-title">
      <h2 id="transition-title">Technical transitions</h2>
      <p>Navigate between transition-a, transition-b and transition-c. A newer navigation cancels the older transition.</p>
      <div ref={veil} className="motion-lab__veil" aria-hidden="true" data-testid="transition-veil" />
    </section>
  );
}
