import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { assetSceneInfo } from "../../experience/diagnostics/assetLabState";
import { frameSampler } from "../../experience/quality/qualityRuntime";
import { getPreferenceState, qualityController, setQualityPreference } from "../../experience/quality/qualityRuntime";
import { QUALITY_TIERS, type QualityPreference } from "../../experience/quality/profiles";

// Experience quality control (Phase 02.5 laboratory). A native radio group: keyboard operable,
// labelled, no custom widget semantics. The public settings menu is future work (HUD phase).

const OPTIONS: QualityPreference[] = ["auto", ...QUALITY_TIERS];
const LABEL: Record<QualityPreference, string> = { auto: "Auto", ultra: "Ultra", high: "High", balanced: "Balanced", lite: "Lite" };

interface Readout {
  buffer: string;
  window: string;
  cooldown: string;
}

/** Diagnostics readout refreshed twice a second (never per frame). */
function useReadout(): Readout {
  const [readout, setReadout] = useState<Readout>({ buffer: "–", window: "–", cooldown: "–" });
  useEffect(() => {
    const update = () => {
      const canvas = (window as unknown as { __ZERO_TO_RENDERING__?: { snapshot(): { canvas: { width: number; height: number; dpr: number } | null } } }).__ZERO_TO_RENDERING__?.snapshot().canvas;
      const last = frameSampler.lastWindow;
      const cooldownUntil = qualityController.getSnapshot().cooldownUntil;
      setReadout({
        buffer: canvas ? `${canvas.width}×${canvas.height} (pixel ratio ${canvas.dpr})` : "no renderer",
        window: last ? `${last.valid ? "valid" : "invalid"} · ${last.samples} samples · p50 ${last.p50.toFixed(1)} ms · p90 ${last.p90.toFixed(1)} ms${last.synthetic ? " · SYNTHETIC" : ""}` : "no samples (idle, demand rendering or reset)",
        cooldown: cooldownUntil > performance.now() ? `${Math.ceil((cooldownUntil - performance.now()) / 100) / 10} s` : "none",
      });
    };
    update();
    const timer = window.setInterval(update, 500);
    return () => window.clearInterval(timer);
  }, []);
  return readout;
}

export function QualityPanel() {
  const snapshot = useSyncExternalStore(qualityController.subscribe, qualityController.getSnapshot);
  const scene = useSyncExternalStore(assetSceneInfo.subscribe, assetSceneInfo.get);
  const readout = useReadout();
  const name = useId();
  const persistence = getPreferenceState().persistence;
  return (
    <section className="motion-lab__panel quality-panel" aria-labelledby={`${name}-title`} data-testid="quality-panel">
      <h2 id={`${name}-title`} className="quality-panel__title">Experience quality</h2>
      <fieldset className="quality-panel__options">
        <legend>Quality preference</legend>
        {OPTIONS.map((option) => (
          <label key={option} className="quality-panel__option">
            <input type="radio" name={name} value={option} checked={snapshot.preference === option} onChange={() => setQualityPreference(option)} data-testid={`quality-${option}`} />
            {LABEL[option]}
          </label>
        ))}
      </fieldset>
      <p className="motion-lab__status" aria-live="polite">
        Requested <strong data-testid="quality-requested">{snapshot.preference}</strong> · effective <strong data-testid="quality-effective">{snapshot.effectiveTier}</strong> · render scale{" "}
        <span data-testid="quality-scale">{snapshot.renderScale}</span> · saved: {persistence}
      </p>
      <p className="motion-lab__status">
        Drawing buffer <span data-testid="quality-buffer">{readout.buffer}</span> · marker variant <span data-testid="quality-variant">{scene?.markerVariant ?? "none"}</span> · cooldown {readout.cooldown} · locked{" "}
        {snapshot.lockedTiers.length ? snapshot.lockedTiers.join(", ") : "none"} · data saver {String(snapshot.dataSaver)}
      </p>
      <p className="motion-lab__status">Frame sampling: {readout.window}</p>
      <ul className="quality-panel__reasons" data-testid="quality-reasons">
        {snapshot.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </section>
  );
}
