import { useEffect, useRef, useSyncExternalStore } from "react";
import { MotionScope, type MotionHandle } from "../../../experience/motion/MotionScope";
import { attachHybridComposition, type HybridCompositionHandle } from "../../../experience/composition/hybridComposition";
import { COMPOSITION_CAMERA, compositionPoseStore, motionChannels } from "../../../experience/diagnostics/motionChannels";
import { DIAGNOSTIC_SCENES } from "../../../experience/diagnostics/diagnosticScenes";
import { rendererController } from "../../../experience/rendering/rendererState";
import { directorSnapshotStore } from "../../../experience/diagnostics/renderDiagnostics";
import { registerLabApi } from "../motionDiagnostics";

// Lab D — Hybrid Composition (owner amendment 2026-12-14).
// TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.
// A real WebGL sphere (shared canvas) moves along the headline:
//   "IN FRONT" (semantic, unmasked)      is painted over the sphere
//   "BEHIND"   (semantic, masked)        the sphere's silhouette is cut out of it → sphere in front
//   "ZERO"     (decorative, aria-hidden) lives behind the canvas inside #scene-host → sphere in front
// All three layers follow ONE progress value through ONE pose. DOM-only fallback: no masks, no
// decorative back layer, the whole headline readable.

export function CompositionLab({
  reducedMotion,
  sceneId = DIAGNOSTIC_SCENES.composition,
  composition = "masked",
}: {
  reducedMotion: boolean;
  /** Phase 02.5: the asset-lab variant uses the managed-model composition scene. */
  sceneId?: string;
  /** Phase 02.5: quality profile composition ("dom" in Lite keeps the whole headline readable). */
  composition?: "masked" | "dom";
}) {
  const section = useRef<HTMLElement>(null);
  const headline = useRef<HTMLHeadingElement>(null);
  const front = useRef<HTMLSpanElement>(null);
  const behind = useRef<HTMLSpanElement>(null);
  const back = useRef<HTMLDivElement | null>(null);
  const slider = useRef<HTMLInputElement>(null);
  const controls = useRef<{ forward(): void; reverse(): void; seek(value: number): void } | null>(null);
  const renderer = useSyncExternalStore(rendererController.subscribe, rendererController.getState);
  const director = useSyncExternalStore(directorSnapshotStore.subscribe, directorSnapshotStore.get);
  const handleRef = useRef<HybridCompositionHandle | null>(null);
  const hybridReady = renderer.status === "ready" && director?.activeId === sceneId && composition === "masked";

  useEffect(() => {
    if (!section.current || !headline.current || !front.current || !behind.current) return;
    const progress = motionChannels.composition;
    const scope = new MotionScope("lab:composition", { root: section.current });
    const hostElement = () => document.getElementById("scene-host");
    // Decorative background typography lives INSIDE the shell's scene host (aria-hidden, no pointer
    // events), painted behind the canvas. Created here, after the shell has committed its DOM.
    const backElement = document.createElement("div");
    backElement.className = "hc-back";
    backElement.setAttribute("aria-hidden", "true");
    backElement.textContent = "ZERO";
    backElement.hidden = true;
    hostElement()?.prepend(backElement);
    back.current = backElement;
    const handle = attachHybridComposition({
      section: section.current,
      headline: headline.current,
      pathStart: front.current,
      pathEnd: behind.current,
      behindSegments: [behind.current],
      backLayer: back.current,
      progress,
      camera: COMPOSITION_CAMERA,
      viewport: () => {
        const rect = hostElement()?.getBoundingClientRect();
        return { width: rect?.width ?? 0, height: rect?.height ?? 0 };
      },
      hostOrigin: () => {
        const rect = hostElement()?.getBoundingClientRect();
        return { left: rect?.left ?? 0, top: rect?.top ?? 0 };
      },
      onPose: (pose) => compositionPoseStore.set(pose),
    });
    handleRef.current = handle;
    let motion: MotionHandle | null = null;
    const run = (to: number) => {
      motion?.kill();
      motion = scope.drive(progress, { to, duration: reducedMotion ? 0 : 2.4 * Math.abs(to - progress.value) + 0.001, ease: "none", label: "composition" });
    };
    const offSlider = progress.subscribe((value) => {
      if (slider.current) slider.current.value = String(Math.round(value * 1000));
    }, { immediate: true });
    const seek = (value: number) => {
      motion?.kill();
      progress.set(value);
    };
    controls.current = { forward: () => run(1), reverse: () => run(0), seek };
    const unregister = registerLabApi("composition", {
      forward: () => run(1),
      reverse: () => run(0),
      pause: () => motion?.pause(),
      seek,
      value: () => progress.value,
      mode: () => handle.mode(),
      pose: () => handle.lastPose(),
      stats: () => handle.stats(),
      segments: () => ({
        front: front.current?.getBoundingClientRect().toJSON(),
        behind: behind.current?.getBoundingClientRect().toJSON(),
        mask: behind.current ? getComputedStyle(behind.current).maskImage || getComputedStyle(behind.current).webkitMaskImage : null,
      }),
    });
    return () => {
      unregister();
      offSlider();
      scope.dispose();
      handle.dispose();
      handleRef.current = null;
      controls.current = null;
      backElement.remove();
      back.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    handleRef.current?.setMode(reducedMotion ? "reduced-motion" : hybridReady ? "hybrid" : "dom-only");
    if (back.current) back.current.hidden = reducedMotion || !hybridReady;
  }, [hybridReady, reducedMotion]);

  return (
    <section ref={section} className="hc-section" data-scene-presentation="window" aria-labelledby="hc-headline">
      <p className="motion-lab__label">Technical motion and composition prototype — not approved final V3 art direction</p>
      <h2 ref={headline} id="hc-headline" className="hc-headline">
        <span ref={front} className="hc-segment hc-front" data-testid="hc-front">IN FRONT</span>{" "}
        <span ref={behind} className="hc-segment hc-behind" data-testid="hc-behind">BEHIND</span>
      </h2>
      <div className="hc-foreground" aria-hidden="true" />
      <div className="motion-lab__buttons hc-controls">
        <button type="button" onClick={() => controls.current?.forward()}>Play forward</button>
        <button type="button" onClick={() => controls.current?.reverse()}>Reverse</button>
        <label>
          Progress
          <input
            ref={slider}
            type="range"
            min={0}
            max={1000}
            defaultValue={0}
            onChange={(event) => controls.current?.seek(Number(event.target.value) / 1000)}
          />
        </label>
      </div>
    </section>
  );
}
