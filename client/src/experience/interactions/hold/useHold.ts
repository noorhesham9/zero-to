// React binding of the hold foundation (Phase 02.4). Creates one HoldMachine per control, attaches
// the DOM controller, and wires the standard interruptions: modal/menu opening, reduced-motion
// changes, unmount (route change). React state changes only on state transitions, never per frame.

import { useEffect, useMemo, useRef, useState } from "react";
import { HoldMachine, type HoldMode, type HoldState, type HoldPolicy } from "./holdMachine";
import { attachHoldControl } from "./holdController";
import { MODAL_OPEN_EVENT } from "../interruptions";
import type { FrameCallback } from "../../motion/scheduler";

export interface UseHoldOptions {
  owner: string;
  subscribeFrame: (callback: FrameCallback) => () => void;
  policy?: Partial<HoldPolicy>;
  disabled?: boolean;
}

export function useHold(mode: HoldMode, options: UseHoldOptions) {
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // One machine per mounted control; StrictMode's double effect run re-creates it cleanly.
  const machineRef = useRef<HoldMachine | null>(null);
  const [machine, setMachine] = useState<HoldMachine | null>(null);
  const [state, setState] = useState<HoldState>("idle");
  const controlRef = useRef<HTMLButtonElement | null>(null);
  const { owner, subscribeFrame, policy } = options;
  const policyKey = useMemo(() => JSON.stringify(policy ?? {}), [policy]);

  useEffect(() => {
    const created = new HoldMachine(mode, { owner, policy: JSON.parse(policyKey) as Partial<HoldPolicy>, reducedMotion: Boolean(reduced) });
    machineRef.current = created;
    setMachine(created);
    setState(created.state);
    const offState = created.onStateChange(setState);
    const control = controlRef.current;
    const binding = control ? attachHoldControl(control, created, { subscribeFrame }) : null;
    const onModal = () => created.cancel("dialog-opened");
    window.addEventListener(MODAL_OPEN_EVENT, onModal);
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onMotion = () => created.setReducedMotion(Boolean(query?.matches));
    query?.addEventListener("change", onMotion);
    return () => {
      query?.removeEventListener("change", onMotion);
      window.removeEventListener(MODAL_OPEN_EVENT, onModal);
      created.cancel("unmount");
      binding?.detach();
      offState();
      created.dispose();
      if (machineRef.current === created) machineRef.current = null;
    };
    // reduced is read once at creation; later changes go through the media-query listener.
  }, [mode, owner, subscribeFrame, policyKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    machine?.setDisabled(Boolean(options.disabled));
  }, [machine, options.disabled]);

  return { controlRef, machine, state };
}
