import { useEffect, useRef, useState } from "react";
import { MotionScope, type MotionHandle } from "../../../experience/motion/MotionScope";
import { MOTION_PRIORITY, motionOwnership, type MotionClaim } from "../../../experience/motion/ownership";
import { motionScheduler } from "../../../experience/motion/gsapRuntime";
import { useHold } from "../../../experience/interactions/hold/useHold";
import { motionChannels } from "../../../experience/diagnostics/motionChannels";
import { registerLabApi } from "../motionDiagnostics";

// Lab E (part 2) — property ownership. The cube's rotation is one owned property:
//   ambient timeline (AMBIENT)  rotates it slowly
//   hold (HOLD)                 preempts the ambient timeline while held, drives the rotation itself
//   scroll request (SCROLL)     is denied while the hold owns the rotation; other properties are free
//   a modal (INTERRUPTION)      interrupts the hold (modal-open event)
// Unrelated DOM controls keep working throughout.

const cubeRotation = { name: "diagnostic cube rotation" };
const subscribeFrame = (callback: (delta: number, time: number) => void) => motionScheduler.subscribeFrame(callback);

export function OwnershipLab() {
  const root = useRef<HTMLElement>(null);
  const [owner, setOwner] = useState<string | null>(null);
  const startRef = useRef<(() => boolean) | null>(null);
  const { controlRef, machine, state } = useHold("decode", { owner: "lab:ownership-hold", subscribeFrame });

  useEffect(() => {
    if (!machine) return;
    const scope = new MotionScope("lab:ownership", { root: root.current });
    const refresh = () => setOwner(motionOwnership.ownerOf(cubeRotation, "rotation"));
    let ambient: MotionHandle | null = null;
    let ambientClaim: MotionClaim | null = null;
    let holdClaim: MotionClaim | null = null;
    const startAmbient = () => {
      ambientClaim = scope.claim(cubeRotation, "rotation", MOTION_PRIORITY.AMBIENT, () => {
        ambient?.kill(); // preempted: stop writing immediately
        refresh();
      });
      if (!ambientClaim) return false;
      ambient?.kill();
      ambient = scope.drive(motionChannels.ambient, { from: motionChannels.ambient.value, to: 1, duration: 8, label: "ambient" });
      refresh();
      return true;
    };
    startRef.current = startAmbient;
    const offState = machine.onStateChange((next) => {
      if (next === "charging" && !holdClaim?.active) {
        holdClaim = motionOwnership.claim({ target: cubeRotation, property: "rotation", owner: "lab:ownership-hold", priority: MOTION_PRIORITY.HOLD });
      }
      if (next === "idle") {
        holdClaim?.release();
        holdClaim = null;
      }
      refresh();
    });
    const offProgress = machine.progress.subscribe((value) => {
      if (holdClaim?.active) motionChannels.ambient.set(value * 0.25);
    });
    const unregister = registerLabApi("ownership", {
      startAmbient,
      ambientActive: () => Boolean(ambient?.isActive()),
      ambientKilled: () => Boolean(ambient?.killed),
      owner: () => motionOwnership.ownerOf(cubeRotation, "rotation"),
      requestScroll: (property: string) => {
        const claim = motionOwnership.claim({ target: cubeRotation, property, owner: "lab:ownership-scroll", priority: MOTION_PRIORITY.SCROLL });
        const granted = Boolean(claim);
        claim?.release();
        return granted;
      },
      holdState: () => machine.state,
    });
    return () => {
      unregister();
      offState();
      offProgress();
      holdClaim?.release();
      scope.dispose();
      startRef.current = null;
      motionChannels.ambient.set(0);
    };
  }, [machine]);

  return (
    <section ref={root} className="motion-lab__panel" aria-labelledby="ownership-title">
      <h2 id="ownership-title">Motion ownership</h2>
      <p>
        Rotation owner: <strong data-testid="rotation-owner">{owner ?? "none"}</strong> · hold state <span data-testid="ownership-hold-state">{state}</span>
      </p>
      <div className="motion-lab__buttons">
        <button type="button" onClick={() => startRef.current?.()}>
          Start ambient rotation
        </button>
        <button ref={controlRef} type="button" className="hold-control">
          <span className="hold-control__ring" aria-hidden="true" />
          <span>Hold to take over rotation</span>
        </button>
      </div>
    </section>
  );
}
