import { useEffect, useSyncExternalStore } from "react";
import { Link, useParams } from "react-router-dom";
import { useDocumentMeta } from "../../components/accessibility/useDocumentMeta";
import { registerDiagnosticScenes } from "../../experience/diagnostics/diagnosticScenes";
import { rendererController } from "../../experience/rendering/rendererState";
import { directorSnapshotStore } from "../../experience/diagnostics/renderDiagnostics";
import { MOTION_LABS } from "./motionLabScenes";
import { installMotionGlobal } from "./motionDiagnostics";
import { UnifiedLab } from "./labs/UnifiedLab";
import { ScrollLab } from "./labs/ScrollLab";
import { HoldLab } from "./labs/HoldLab";
import { CompositionLab } from "./labs/CompositionLab";
import { TransitionLab } from "./labs/TransitionLab";
import { OwnershipLab } from "./labs/OwnershipLab";
import "./motionLab.css";

// Motion lab (Phase 02.4). DEVELOPMENT AND DIAGNOSTICS BUILDS ONLY (app/router.tsx).
// TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.
// Labs exercise the real infrastructure: the persistent shell, the shared renderer and Scene
// Director, GSAP through owned motion scopes, ScrollTrigger on native scroll, the hold foundation
// and the hybrid composition controller.

registerDiagnosticScenes();
installMotionGlobal();

const reducedMotionQuery = () => window.matchMedia("(prefers-reduced-motion: reduce)");
const subscribeReduced = (listener: () => void) => {
  const query = reducedMotionQuery();
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
const readReduced = () => reducedMotionQuery().matches;

export function MotionLabPage() {
  const { lab = "unified" } = useParams();
  const reducedMotion = useSyncExternalStore(subscribeReduced, readReduced);
  const renderer = useSyncExternalStore(rendererController.subscribe, rendererController.getState);
  const director = useSyncExternalStore(directorSnapshotStore.subscribe, directorSnapshotStore.get);
  useDocumentMeta({ title: `Motion lab — ${lab}`, description: "Development diagnostics for motion, interaction and composition." });
  useEffect(() => installMotionGlobal(), []);

  const isTransition = lab.startsWith("transition-");
  return (
    <div className="motion-lab" data-lab={lab}>
      <header className="motion-lab__header">
        <p className="motion-lab__label">Technical motion and composition prototype — not approved final V3 art direction</p>
        <h1 className="motion-lab__title">Motion lab</h1>
        <nav aria-label="Motion labs">
          <ul role="list" className="motion-lab__links">
            {Object.keys(MOTION_LABS).map((slug) => (
              <li key={slug}>
                <Link to={`/__motion-lab/${slug}`} aria-current={slug === lab ? "page" : undefined}>
                  {slug}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/work">Work archive (no scene)</Link>
            </li>
          </ul>
        </nav>
        <p className="motion-lab__status">
          Renderer <span data-testid="motion-renderer-status">{renderer.status}</span> · scene{" "}
          <span data-testid="motion-active-scene">{director?.activeId ?? "none"}</span> · reduced motion {String(reducedMotion)}
        </p>
      </header>
      {(lab === "unified" || lab === "dom") && <UnifiedLab domOnly={lab === "dom"} />}
      {lab === "scroll" && <ScrollLab reducedMotion={reducedMotion} />}
      {lab === "hold" && <HoldLab />}
      {lab === "composition" && <CompositionLab reducedMotion={reducedMotion} />}
      {lab === "ownership" && <OwnershipLab />}
      {/* Kept mounted across transition-a/b/c so the installed driver survives those navigations. */}
      {isTransition && <TransitionLab reducedMotion={reducedMotion} />}
    </div>
  );
}
