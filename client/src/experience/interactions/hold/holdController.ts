// DOM binding of a HoldMachine to a dedicated hold control (Phase 02.4).
// See INTERACTION-AND-INPUT-FOUNDATION.md.
//
// - Pointer Events (mouse, touch, pen): primary button only; pointer capture on the control, so a
//   release outside the control still arrives; if capture fails, a window-level pointerup for the
//   owning pointer is used instead. pointercancel and lostpointercapture (while still pressed)
//   cancel safely.
// - Keyboard: Space and Enter on the focused control; auto-repeat keydown is ignored; keyup of the
//   owning key releases; losing focus while a key holds cancels.
// - Window blur and a hidden document cancel unfinished or temporary states (a completed create stays).
// - Restrictions (no text selection, no context menu, touch-action: none) apply to the control only,
//   never to the page (CSS class `hold-control` + contextmenu handler on the control).
// - Time comes from the shared motion clock (subscribeFrame), attached only while the machine is
//   charging or restoring. Progress is mirrored to the CSS custom property --hold-progress without
//   React rendering.

import type { HoldMachine } from "./holdMachine";
import type { InputSource } from "../input";
import type { FrameCallback } from "../../motion/scheduler";

export interface HoldControlOptions {
  subscribeFrame: (callback: FrameCallback) => () => void;
  /** Element(s) that receive --hold-progress (default: the control). */
  progressTargets?: HTMLElement[];
}

export interface HoldControlStats {
  listeners: number;
  ticking: boolean;
  captureFailures: number;
}

export function attachHoldControl(control: HTMLElement, machine: HoldMachine, options: HoldControlOptions): { detach(): void; stats(): HoldControlStats } {
  const targets = options.progressTargets ?? [control];
  let unsubscribeFrame: (() => void) | null = null;
  let captureFailures = 0;
  let windowPointerUp: ((event: PointerEvent) => void) | null = null;
  const removers: Array<() => void> = [];
  const listen = <K extends keyof HTMLElementEventMap>(target: HTMLElement | Window | Document, type: K | string, handler: (event: never) => void, options?: AddEventListenerOptions) => {
    target.addEventListener(type, handler as EventListener, options);
    removers.push(() => target.removeEventListener(type, handler as EventListener, options));
  };

  const pointerSource = (event: PointerEvent): InputSource => ({ kind: "pointer", id: event.pointerId, pointerType: event.pointerType || "mouse" });
  const keySource = (event: KeyboardEvent): InputSource => ({ kind: "keyboard", code: event.code || event.key });

  let subscribing = false;
  const syncTicking = () => {
    if (machine.needsTick && !unsubscribeFrame && !subscribing) {
      subscribing = true;
      const off = options.subscribeFrame((delta) => machine.tick(delta));
      subscribing = false;
      // Defensive: if the machine stopped needing time while subscribing, do not keep the clock.
      if (machine.needsTick) unsubscribeFrame = off;
      else off();
    } else if (!machine.needsTick && unsubscribeFrame) {
      unsubscribeFrame();
      unsubscribeFrame = null;
    }
  };
  const clearWindowPointerUp = () => {
    if (windowPointerUp) window.removeEventListener("pointerup", windowPointerUp);
    windowPointerUp = null;
  };

  const offState = machine.onStateChange((state) => {
    control.dataset.holdState = state;
    syncTicking();
  });
  const offProgress = machine.progress.subscribe((value) => {
    for (const target of targets) target.style.setProperty("--hold-progress", value.toFixed(4));
  }, { immediate: true });
  control.dataset.holdState = machine.state;
  control.dataset.holdMode = machine.mode;

  listen(control, "pointerdown", (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const source = pointerSource(event);
    if (!machine.press(source)) return;
    event.preventDefault(); // no text selection / emulated mouse events from this control
    try {
      control.setPointerCapture(event.pointerId);
    } catch {
      captureFailures += 1;
      clearWindowPointerUp();
      windowPointerUp = (up: PointerEvent) => {
        if (up.pointerId === event.pointerId) {
          machine.release(pointerSource(up));
          clearWindowPointerUp();
        }
      };
      window.addEventListener("pointerup", windowPointerUp);
    }
  });
  listen(control, "pointerup", (event: PointerEvent) => {
    machine.release(pointerSource(event));
  });
  listen(control, "pointercancel", (event: PointerEvent) => {
    const owner = machine.inputOwner;
    if (owner?.kind === "pointer" && owner.id === event.pointerId) machine.cancel("pointer-cancel");
  });
  listen(control, "lostpointercapture", (event: PointerEvent) => {
    // Fires after every normal release too; only a capture lost while still owning the hold cancels it.
    const owner = machine.inputOwner;
    if (owner?.kind === "pointer" && owner.id === event.pointerId) machine.cancel("lost-capture");
  });
  listen(control, "keydown", (event: KeyboardEvent) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault(); // Space would scroll, Enter would click
    if (event.repeat) return;
    machine.press(keySource(event));
  });
  listen(control, "keyup", (event: KeyboardEvent) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    machine.release(keySource(event));
  });
  listen(control, "click", (event: MouseEvent) => event.preventDefault()); // activation is the hold, not click
  listen(control, "contextmenu", (event: MouseEvent) => event.preventDefault());
  listen(control, "blur", () => {
    if (machine.inputOwner?.kind === "keyboard") machine.cancel("focus-lost");
  });
  listen(window, "blur", () => machine.cancel("window-blur"));
  listen(document, "visibilitychange", () => {
    if (document.visibilityState === "hidden") machine.cancel("hidden");
  });

  return {
    detach() {
      for (const remove of removers.splice(0)) remove();
      clearWindowPointerUp();
      offState();
      offProgress();
      unsubscribeFrame?.();
      unsubscribeFrame = null;
    },
    stats: () => ({ listeners: removers.length + (windowPointerUp ? 1 : 0), ticking: unsubscribeFrame !== null, captureFailures }),
  };
}
