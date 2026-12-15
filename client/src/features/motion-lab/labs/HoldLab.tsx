import { useEffect, useRef, useState } from "react";
import { useHold } from "../../../experience/interactions/hold/useHold";
import type { HoldMode } from "../../../experience/interactions/hold/holdMachine";
import { motionScheduler } from "../../../experience/motion/gsapRuntime";
import { motionChannels } from "../../../experience/diagnostics/motionChannels";
import { rendererController } from "../../../experience/rendering/rendererState";
import { directorSnapshotStore } from "../../../experience/diagnostics/renderDiagnostics";
import { ModalDialog } from "../../../components/ui/ModalDialog";
import { registerLabApi } from "../motionDiagnostics";

// Lab C — the three hold modes on ONE shared foundation, with visibly different completion:
//   create     the completed transformation stays after release (persistent)
//   decode     the reveal exists only while held; release restores (temporary)
//   transform  the transformation exists only while held; release restores (temporary)
// Every control has an ordinary alternative that needs no continuous pressure. The diagnostic
// "decoded" layers are placeholders, not campaign information.

const subscribeFrame = (callback: (delta: number, time: number) => void) => motionScheduler.subscribeFrame(callback);

const COPY: Record<HoldMode, { title: string; result: string; alternative: string }> = {
  create: { title: "Hold to Create — persistent", result: "Created: diagnostic composition committed (persists after release)", alternative: "Complete without holding" },
  decode: { title: "Hold to Decode — temporary reveal", result: "Decoded: diagnostic layer A · diagnostic layer B (only while held)", alternative: "Show decoded state" },
  transform: { title: "Hold to Transform — temporary", result: "Transformed: diagnostic assembly (only while held)", alternative: "Show transformed state" },
};

// Diagnostics-only timing override (?holdMs=…) so stress tests do not take minutes; timing is
// configurable by design (HoldPolicy). Restoration keeps the 550/1600 ratio.
const timingOverride = (() => {
  const value = Number(new URLSearchParams(window.location.search).get("holdMs"));
  return value > 0 ? { chargeMs: value, restoreFullMs: Math.round((value * 550) / 1600) } : undefined;
})();

export function HoldCard({ mode, disabled }: { mode: HoldMode; disabled: boolean }) {
  const { controlRef, machine, state } = useHold(mode, { owner: `lab:hold-${mode}`, subscribeFrame, disabled, policy: timingOverride });
  const card = useRef<HTMLElement>(null);
  const [alternativeOn, setAlternativeOn] = useState(false);

  useEffect(() => {
    if (!machine) return;
    const offProgress = machine.progress.subscribe((value) => {
      card.current?.style.setProperty("--hold-progress", value.toFixed(4));
      if (mode === "create") motionChannels.hold.set(value);
    }, { immediate: true });
    // Lifecycle interruptions: context loss, scene replacement.
    let status = rendererController.getState().status;
    const offRenderer = rendererController.subscribe(() => {
      const next = rendererController.getState().status;
      if (next === "context-lost" && status !== "context-lost") machine.cancel("context-lost");
      status = next;
    });
    let activeId = directorSnapshotStore.get()?.activeId ?? null;
    const offDirector = directorSnapshotStore.subscribe(() => {
      const next = directorSnapshotStore.get()?.activeId ?? null;
      if (activeId !== null && next !== activeId) machine.cancel("scene-replaced");
      activeId = next;
    });
    const unregister = registerLabApi(`hold-${mode}`, {
      state: () => machine.state,
      progress: () => machine.progress.value,
      completions: () => machine.completions,
      owner: () => machine.inputOwner,
      lastCancelReason: () => machine.lastCancelReason,
      cancel: (reason: Parameters<typeof machine.cancel>[0]) => machine.cancel(reason),
      reset: () => machine.reset(),
      progressListeners: () => machine.progress.listenerCount,
    });
    return () => {
      unregister();
      offProgress();
      offRenderer();
      offDirector();
      if (mode === "create") motionChannels.hold.set(0);
    };
  }, [machine, mode]);

  const copy = COPY[mode];
  const showing = state === "completed" || state === "active";
  return (
    <article ref={card} className="hold-card" data-hold-card={mode} aria-labelledby={`hold-${mode}-title`}>
      <h3 id={`hold-${mode}-title`}>{copy.title}</h3>
      <button ref={controlRef} type="button" className="hold-control" aria-describedby={`hold-${mode}-state`} disabled={disabled}>
        <span className="hold-control__ring" aria-hidden="true" />
        <span>Hold to {mode}</span>
      </button>
      <p id={`hold-${mode}-state`}>
        State: <strong data-testid={`hold-${mode}-state`}>{state}</strong>
      </p>
      <p className="hold-card__result" data-visible={showing} data-testid={`hold-${mode}-result`}>
        {copy.result}
      </p>
      {mode === "create" ? (
        <div className="motion-lab__buttons">
          <button type="button" onClick={() => machine?.showCompletedWithoutHold()} disabled={disabled}>{copy.alternative}</button>
          <button type="button" onClick={() => machine?.reset()}>Reset (diagnostic)</button>
        </div>
      ) : (
        <button
          type="button"
          aria-pressed={alternativeOn}
          disabled={disabled}
          onClick={() => {
            if (alternativeOn) machine?.endAlternative();
            else machine?.showCompletedWithoutHold();
            setAlternativeOn(!alternativeOn);
          }}
        >
          {copy.alternative}
        </button>
      )}
      {mode === "decode" && (
        <details className="hold-card__reading">
          <summary>Read the diagnostic layers (no hold needed)</summary>
          <p>Diagnostic layer A and diagnostic layer B. Placeholder text: no campaign information is shown in this phase.</p>
        </details>
      )}
    </article>
  );
}

export function HoldLab() {
  const [disabled, setDisabled] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  useEffect(() => registerLabApi("hold", { openDialog: () => setDialogOpen(true), closeDialog: () => setDialogOpen(false), setDisabled }), []);
  return (
    <section className="motion-lab__panel" aria-labelledby="hold-title">
      <h2 id="hold-title">Hold modes</h2>
      <div className="motion-lab__buttons">
        <label>
          <input type="checkbox" checked={disabled} onChange={(event) => setDisabled(event.target.checked)} /> Disable controls
        </label>
        <button type="button" onClick={() => setDialogOpen(true)}>Open test dialog</button>
      </div>
      <div className="hold-grid">
        <HoldCard mode="create" disabled={disabled} />
        <HoldCard mode="decode" disabled={disabled} />
        <HoldCard mode="transform" disabled={disabled} />
      </div>
      <ModalDialog open={dialogOpen} onClose={() => setDialogOpen(false)} labelledBy="hold-dialog-title" id="hold-test-dialog">
        <h2 id="hold-dialog-title">Test dialog</h2>
        <p>Opening a modal interrupts unfinished and temporary holds.</p>
        <button type="button" onClick={() => setDialogOpen(false)}>Close dialog</button>
      </ModalDialog>
    </section>
  );
}
