import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, useParams } from "react-router-dom";
import { ModalDialog } from "../../components/ui/ModalDialog";
import { PillButton } from "../../components/ui/Pill";
import { useDocumentMeta } from "../../components/accessibility/useDocumentMeta";
import { paths } from "../../app/routing/routes";
import { canRetry, rendererController } from "../../experience/rendering/rendererState";
import { DIAGNOSTICS_GLOBAL, directorSnapshotStore, type RenderDiagnosticsApi, type RenderSnapshot } from "../../experience/diagnostics/renderDiagnostics";
import { registerDiagnosticScenes } from "../../experience/diagnostics/diagnosticScenes";
import { LAB_SCENES } from "./renderLabScenes";
import "./renderLab.css";

// Render lab (Phase 02.3). DEVELOPMENT AND DIAGNOSTICS BUILDS ONLY: the route is registered only
// when import.meta.env.DEV or the "diagnostics" build mode is active (app/router.tsx), so the
// normal production build contains neither this page nor the diagnostic scenes.
//
// It exercises the real persistent shell: the scene is selected through the route handle, the
// Scene Director runs inside the shell-owned renderer, and navigation uses the real router.

registerDiagnosticScenes();

const labPath = (slug: string) => `/__render-lab/${slug}`;

/** Diagnostics readout, refreshed twice a second (lab only; never per frame). */
function useDiagnosticsReadout() {
  const [readout, setReadout] = useState<{ snapshot: RenderSnapshot; events: string[] } | null>(null);
  useEffect(() => {
    const read = () => {
      const api = (window as unknown as Record<string, RenderDiagnosticsApi | undefined>)[DIAGNOSTICS_GLOBAL];
      if (!api) return;
      setReadout({
        snapshot: api.snapshot(),
        events: api.events().slice(-6).map((event) => `${event.type} ${event.sceneId ?? "—"} #${event.token}${event.detail ? ` (${event.detail})` : ""}`),
      });
    };
    read();
    const timer = setInterval(read, 500);
    return () => clearInterval(timer);
  }, []);
  return readout;
}

export function RenderLabPage() {
  const { scene = "geometry" } = useParams();
  const renderer = useSyncExternalStore(rendererController.subscribe, rendererController.getState);
  const director = useSyncExternalStore(directorSnapshotStore.subscribe, directorSnapshotStore.get);
  const [dialogOpen, setDialogOpen] = useState(false);
  const readout = useDiagnosticsReadout();
  const snap = readout?.snapshot;
  useDocumentMeta({ title: `Render lab — ${scene}`, description: "Development diagnostics for the shared renderer." });

  return (
    <div className="render-lab">
      <section className="render-lab__window" data-scene-presentation="window" aria-labelledby="render-lab-title">
        <div className="render-lab__copy">
          <p className="render-lab__label">Technical rendering prototype — not approved V3 art direction</p>
          <h1 id="render-lab-title" className="render-lab__title">Render lab</h1>
          <p className="render-lab__lead">
            DOM text over the shared canvas. Requested scene: <strong data-testid="lab-scene">{scene}</strong>.
          </p>
        </div>

        <div className="render-lab__panel">
          <nav aria-label="Diagnostic scenes">
            <ul role="list" className="render-lab__links">
              {Object.keys(LAB_SCENES).map((slug) => (
                <li key={slug}>
                  <Link to={labPath(slug)} aria-current={slug === scene ? "page" : undefined}>
                    {slug}
                  </Link>
                </li>
              ))}
              <li>
                <Link to={paths.work}>Work archive (no scene)</Link>
              </li>
            </ul>
          </nav>
          <dl className="render-lab__status">
            <dt>Renderer</dt>
            <dd data-testid="lab-renderer-status">{renderer.status}</dd>
            <dt>Director</dt>
            <dd data-testid="lab-director-status">{director?.status ?? "not loaded"}</dd>
            <dt>Active scene</dt>
            <dd data-testid="lab-active-scene">{director?.activeId ?? "none"}</dd>
            {snap && (
              <>
                <dt>Identity</dt>
                <dd data-testid="lab-identity">
                  canvas #{snap.identity.canvasId} · renderer #{snap.identity.rendererId} · context #{snap.identity.contextId} · created{" "}
                  {snap.counters.rendererCreations}
                </dd>
                <dt>Resources</dt>
                <dd data-testid="lab-resources">
                  owned live {(snap.ledger as { live: number }).live} · shared {snap.sharedResources} · GPU geometries {snap.memory?.geometries ?? "—"} ·
                  textures {snap.memory?.textures ?? "—"} · programs {snap.programs ?? "—"}
                </dd>
                <dt>Frames</dt>
                <dd>
                  {snap.counters.frames} rendered · loop {snap.frameloop ?? "—"}
                </dd>
                <dt>Backend</dt>
                <dd>{snap.backend?.renderer ?? "—"}</dd>
              </>
            )}
          </dl>
          {readout && (
            <details className="render-lab__events">
              <summary>Lifecycle events (latest 6)</summary>
              <ol>
                {readout.events.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ol>
            </details>
          )}
          <div className="render-lab__actions">
            <PillButton variant="secondary" onClick={() => setDialogOpen(true)}>
              Open test dialog
            </PillButton>
            {canRetry(renderer) && (
              <PillButton
                variant="secondary"
                disabled={renderer.releasePending}
                onClick={() => rendererController.dispatch({ type: "retry" })}
              >
                Retry renderer
              </PillButton>
            )}
          </div>
        </div>
      </section>

      <section className="render-lab__opaque" data-theme="editorial" data-scene-presentation="opaque" aria-labelledby="render-lab-opaque">
        <h2 id="render-lab-opaque">Opaque editorial section</h2>
        <p>This section keeps its theme background and covers the shared canvas behind it.</p>
      </section>

      <ModalDialog open={dialogOpen} onClose={() => setDialogOpen(false)} labelledBy="render-lab-dialog-title" className="render-lab__dialog">
        <h2 id="render-lab-dialog-title">Test dialog</h2>
        <p>A native modal dialog renders in the top layer, above the shared canvas.</p>
        <PillButton variant="secondary" onClick={() => setDialogOpen(false)}>
          Close dialog
        </PillButton>
      </ModalDialog>
    </div>
  );
}
