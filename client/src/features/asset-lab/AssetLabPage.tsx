import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, useParams } from "react-router-dom";
import { useDocumentMeta } from "../../components/accessibility/useDocumentMeta";
import { registerDiagnosticScenes, DIAGNOSTIC_SCENES } from "../../experience/diagnostics/diagnosticScenes";
import { registerDiagnosticAssets, DIAG_ASSETS } from "../../experience/diagnostics/diagnosticAssets";
import { rendererController } from "../../experience/rendering/rendererState";
import { directorSnapshotStore } from "../../experience/diagnostics/renderDiagnostics";
import { assetManager, assetRegistry } from "../../experience/assets/assetRuntime";
import { ProgressGroup, type ProgressSnapshot } from "../../experience/assets/progress";
import type { AssetHandle } from "../../experience/assets/AssetManager";
import { qualityController } from "../../experience/quality/qualityRuntime";
import { labEnvironment, labGpuLoad } from "../../experience/diagnostics/assetLabState";
import { installMotionGlobal } from "../motion-lab/motionDiagnostics";
import { CompositionLab } from "../motion-lab/labs/CompositionLab";
import { HoldCard } from "../motion-lab/labs/HoldLab";
import { ScrollLab } from "../motion-lab/labs/ScrollLab";
import { TransitionLab } from "../motion-lab/labs/TransitionLab";
import { ASSET_LABS } from "./assetLabScenes";
import { installAssetGlobals } from "./assetDiagnostics";
import { QualityPanel } from "./QualityPanel";
import "../motion-lab/motionLab.css";
import "./assetLab.css";

// Asset and quality lab (Phase 02.5). DEVELOPMENT AND DIAGNOSTICS BUILDS ONLY (app/router.tsx).
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

registerDiagnosticAssets();
registerDiagnosticScenes();
installMotionGlobal();
installAssetGlobals();

const TRANSITIONS = new URLSearchParams(window.location.search).get("transition") === "1";
const reducedMotionQuery = () => window.matchMedia("(prefers-reduced-motion: reduce)");
const subscribeReduced = (listener: () => void) => {
  const query = reducedMotionQuery();
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
const readReduced = () => reducedMotionQuery().matches;

const BATCH = [DIAG_ASSETS.marker, DIAG_ASSETS.externalCube, DIAG_ASSETS.patternKtx2, DIAG_ASSETS.studio, DIAG_ASSETS.posterImage, DIAG_ASSETS.webpSample];

function useAssetSnapshot() {
  const [snapshot, setSnapshot] = useState(() => assetManager.snapshot());
  useEffect(() => assetManager.subscribe(() => setSnapshot(assetManager.snapshot())), []);
  return snapshot;
}

function ProgressReadout({ snapshot }: { snapshot: ProgressSnapshot | null }) {
  if (!snapshot) return <p className="motion-lab__status">No batch loaded.</p>;
  const percent = snapshot.fraction === null ? null : Math.floor(snapshot.fraction * 100);
  return (
    <div className="asset-progress" data-testid="asset-progress" data-phase={snapshot.phase} data-determinate={String(snapshot.determinate)}>
      {percent === null ? (
        <progress aria-label="Asset loading" />
      ) : (
        <progress aria-label="Asset loading" max={100} value={percent} />
      )}
      <p className="motion-lab__status" aria-live="polite">
        {snapshot.phase} · {snapshot.items.ready}/{snapshot.items.total} ready ({snapshot.fromCache} from cache) · {Math.round(snapshot.transfer.loaded / 1024)} kB
        {snapshot.transfer.total === null ? " of unknown size" : ` of ${Math.round(snapshot.transfer.total / 1024)} kB`}
        {percent === null ? "" : ` (${percent} %)`} · required ready {String(snapshot.requiredReady)}
      </p>
    </div>
  );
}

function AssetPanel() {
  const snapshot = useAssetSnapshot();
  const environment = useSyncExternalStore(labEnvironment.subscribe, labEnvironment.get);
  const [batch, setBatch] = useState<{ group: ProgressGroup; handles: AssetHandle[] } | null>(null);
  const [progress, setProgress] = useState<ProgressSnapshot | null>(null);
  const [fallbackResult, setFallbackResult] = useState<string>("");
  useEffect(() => {
    if (!batch) return;
    const update = () => setProgress(batch.group.snapshot());
    update();
    return assetManager.subscribe(update);
  }, [batch]);
  useEffect(() => () => batch?.handles.forEach((handle) => handle.release()), [batch]);

  const loadBatch = () => {
    const group = new ProgressGroup();
    const tier = qualityController.getSnapshot().profile.assetTier;
    const handles = BATCH.map((id) => group.add(assetManager.acquire(id, { consumer: "lab:batch", tier })));
    setBatch({ group, handles });
  };
  const tryFallback = async (id: string) => {
    const handle = assetManager.acquire(id, { consumer: "lab:fallback", tier: qualityController.getSnapshot().profile.assetTier });
    try {
      await handle.ready;
      setFallbackResult(`${id} → delivered ${handle.resolvedId()} (${handle.variantId()})`);
    } catch (error) {
      setFallbackResult(`${id} → failed: ${(error as Error).message}`);
    } finally {
      handle.release();
    }
  };
  return (
    <section className="motion-lab__panel" aria-labelledby="asset-panel-title">
      <h2 id="asset-panel-title" className="quality-panel__title">Assets</h2>
      <div className="motion-lab__buttons">
        <button type="button" onClick={loadBatch}>Load fixture batch</button>
        <button type="button" onClick={() => setBatch(null)}>Release batch</button>
        <button type="button" onClick={() => assetManager.evictUnused()}>Evict unused</button>
        <button type="button" onClick={() => tryFallback(DIAG_ASSETS.missingDependency)}>Missing dependency</button>
        <button type="button" onClick={() => tryFallback(DIAG_ASSETS.invalidModel)}>Corrupt GLB</button>
        <button type="button" onClick={() => tryFallback(DIAG_ASSETS.corruptedKtx2)}>Corrupt KTX2</button>
        <label>
          Environment{" "}
          <select value={environment} onChange={(event) => labEnvironment.set(event.target.value as "studio" | "invalid" | "off")}>
            <option value="studio">Studio HDR</option>
            <option value="invalid">Invalid HDR</option>
            <option value="off">Off</option>
          </select>
        </label>
        <button type="button" onClick={() => labGpuLoad.set(labGpuLoad.get() > 0 ? 0 : 600)}>Toggle GPU load</button>
      </div>
      <ProgressReadout snapshot={progress} />
      <p className="motion-lab__status" data-testid="asset-fallback-result" aria-live="polite">{fallbackResult}</p>
      <p className="motion-lab__status">
        Entries {snapshot.cache.entries} · leases {snapshot.leases} · unused cached {snapshot.cache.retainedUnused} · ≈{Math.round(snapshot.cache.bytesEstimate / 1024)} kB estimated · evictions {snapshot.counters.evictions} ·
        deduplicated {snapshot.counters.deduplicated} · cache hits {snapshot.counters.cacheHits} · cancelled {snapshot.counters.cancelledQueued + snapshot.counters.cancelledTransfers} · late results disposed {snapshot.counters.lateResultsDisposed}
      </p>
      <p className="motion-lab__status" data-testid="asset-queue">
        Queue: running {snapshot.queue.running}/{snapshot.queue.concurrency} · waiting {snapshot.queue.waiting}
        {snapshot.queue.waitingKeys.length ? ` (${snapshot.queue.waitingKeys.join(", ")})` : ""} · paused {String(snapshot.queue.paused)} · GPU generation {snapshot.gpu.generation}
      </p>
      <table className="asset-table">
        <caption className="visually-hidden">Asset cache entries</caption>
        <thead>
          <tr><th scope="col">Asset</th><th scope="col">Priority</th><th scope="col">Variant</th><th scope="col">Stage</th><th scope="col">Leases</th><th scope="col">Transfer</th><th scope="col">Facts</th></tr>
        </thead>
        <tbody>
          {snapshot.entries.map((entry) => (
            <tr key={entry.key}>
              <td>{entry.id}{assetRegistry.has(entry.id) && assetRegistry.resolve(entry.id).required ? " (required)" : " (optional)"}</td>
              <td>P0{assetRegistry.has(entry.id) ? assetRegistry.resolve(entry.id).priority : "?"}</td>
              <td>{entry.variant}</td><td>{entry.stage}</td><td>{entry.refs}</td>
              <td>{Math.round(entry.transfer.loaded / 1024)} kB{entry.transfer.total === null ? " / unknown" : ` / ${Math.round(entry.transfer.total / 1024)} kB`}</td>
              <td>{Object.entries(entry.facts).filter(([key]) => ["transcodedTo", "triangles", "pmrem", "format"].includes(key)).map(([key, value]) => `${key}: ${String(value)}`).join(" · ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function AssetLabPage() {
  const { lab = "assets" } = useParams();
  const reducedMotion = useSyncExternalStore(subscribeReduced, readReduced);
  const renderer = useSyncExternalStore(rendererController.subscribe, rendererController.getState);
  const director = useSyncExternalStore(directorSnapshotStore.subscribe, directorSnapshotStore.get);
  const quality = useSyncExternalStore(qualityController.subscribe, qualityController.getSnapshot);
  useDocumentMeta({ title: `Asset lab — ${lab}`, description: "Development diagnostics for assets and adaptive quality." });
  useEffect(() => {
    installMotionGlobal();
    installAssetGlobals();
  }, []);
  return (
    <div className="motion-lab asset-lab" data-lab={lab}>
      <header className="motion-lab__header">
        <p className="motion-lab__label">Technical asset and quality prototypes — not approved final V3 art direction</p>
        <h1 className="motion-lab__title">Asset lab</h1>
        <nav aria-label="Asset labs">
          <ul role="list" className="motion-lab__links">
            {Object.keys(ASSET_LABS).map((slug) => (
              <li key={slug}>
                <Link to={`/__asset-lab/${slug}`} aria-current={slug === lab ? "page" : undefined}>{slug}</Link>
              </li>
            ))}
            <li><Link to="/work">Work archive (no scene)</Link></li>
          </ul>
        </nav>
        <p className="motion-lab__status">
          Renderer <span data-testid="asset-renderer-status">{renderer.status}</span> · scene <span data-testid="asset-active-scene">{director?.activeId ?? "none"}</span> · quality{" "}
          <span data-testid="asset-quality">{quality.effectiveTier}</span> · reduced motion {String(reducedMotion)}
        </p>
      </header>
      <QualityPanel />
      {/* Phase 02.6 (Gate C): ?transition=1 runs the technical transition driver between asset labs. */}
      {TRANSITIONS ? <TransitionLab reducedMotion={reducedMotion} /> : null}
      {lab === "integrated" ? (
        <>
          <CompositionLab reducedMotion={reducedMotion} sceneId={DIAGNOSTIC_SCENES.assetComposition} composition={quality.profile.composition} />
          <section className="motion-lab__panel" aria-label="Hold controls">
            <div className="hold-grid">
              <HoldCard mode="create" disabled={false} />
              <HoldCard mode="decode" disabled={false} />
              <HoldCard mode="transform" disabled={false} />
            </div>
          </section>
          <ScrollLab reducedMotion={reducedMotion} />
        </>
      ) : (
        <AssetPanel />
      )}
    </div>
  );
}
