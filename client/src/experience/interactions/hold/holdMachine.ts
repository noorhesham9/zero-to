// Shared hold state machine (Phase 02.4). See HOLD-STATE-MACHINE.md and HOLD-MODE-BEHAVIOR-CONTRACTS.md.
//
// ONE implementation, THREE behavioural policies (spec §6, locked):
//   create     persistent completion: once complete, releasing keeps the transformation
//   decode     temporary reveal: complete only while held; any release restores
//   transform  temporary transformation: like decode for completion/restoration, but its own event
//              identity (creation/assembly, not campaign information) and provisional timing
//
// States: idle → charging → (completed | active) ; charging/active → restoring → idle ;
// interrupted is a transient state entered on cancellation (reported, then restoring/idle);
// disposed is final. `completed` exists only for create; `active` only for decode/transform.
//
// Progress (0..1) is the single authoritative value for every visual consumer.
// Time only advances in tick(dtMs); input events are applied in call order between ticks
// (deterministic ordering rules: HOLD-STATE-MACHINE.md §4). Each tick is clamped to maxStepMs,
// so a long frame gap (background tab, debugger) can never complete a hold in one step.
// Restoration runs at constant speed from the current progress: duration = restoreFullMs × progress.

import { ProgressValue } from "../../motion/progress";
import { MotionEvents, motionEvents } from "../../motion/events";
import { InputOwnership, describeInput, type InputSource } from "../input";

export type HoldMode = "create" | "decode" | "transform";
export type HoldState = "idle" | "charging" | "completed" | "active" | "restoring" | "interrupted" | "disposed";
export type HoldCancelReason =
  | "pointer-cancel"
  | "lost-capture"
  | "focus-lost"
  | "window-blur"
  | "hidden"
  | "navigation"
  | "scene-replaced"
  | "dialog-opened"
  | "context-lost"
  | "reduced-motion-changed"
  | "disabled"
  | "unmount";

export interface HoldPolicy {
  mode: HoldMode;
  completion: "persistent" | "temporary";
  /** Charge time to completion (ms). */
  chargeMs: number;
  /** Restoration time from full progress (ms); partial progress restores proportionally faster. */
  restoreFullMs: number;
  /** Event milestones during charging (ms). */
  milestonesMs: readonly number[];
  /** Largest time step accepted by one tick (ms). */
  maxStepMs: number;
  /** Final timing still to be tuned (transform: Phase 07). */
  provisional: boolean;
}

const MILESTONES = Object.freeze([400, 800, 1200]);

export const HOLD_POLICIES: Readonly<Record<HoldMode, HoldPolicy>> = Object.freeze({
  create: Object.freeze({ mode: "create", completion: "persistent", chargeMs: 1600, restoreFullMs: 550, milestonesMs: MILESTONES, maxStepMs: 100, provisional: false }),
  decode: Object.freeze({ mode: "decode", completion: "temporary", chargeMs: 1600, restoreFullMs: 550, milestonesMs: MILESTONES, maxStepMs: 100, provisional: false }),
  transform: Object.freeze({ mode: "transform", completion: "temporary", chargeMs: 1600, restoreFullMs: 550, milestonesMs: MILESTONES, maxStepMs: 100, provisional: true }),
});

export interface HoldMachineOptions {
  owner?: string;
  policy?: Partial<HoldPolicy>;
  events?: MotionEvents;
  reducedMotion?: boolean;
}

export class HoldMachine {
  readonly policy: HoldPolicy;
  readonly progress: ProgressValue;
  readonly owner: string;
  private stateValue: HoldState = "idle";
  private readonly input = new InputOwnership();
  private readonly events: MotionEvents;
  private readonly stateListeners = new Set<(state: HoldState) => void>();
  private elapsed = 0;
  private reducedMotion: boolean;
  private disabled = false;
  private nextMilestone = 0;
  /** Completion events emitted (one per arrival at full progress). */
  completions = 0;
  lastCancelReason: HoldCancelReason | null = null;

  constructor(
    readonly mode: HoldMode,
    options: HoldMachineOptions = {},
  ) {
    this.policy = Object.freeze({ ...HOLD_POLICIES[mode], ...options.policy, mode });
    this.owner = options.owner ?? `hold:${mode}`;
    this.events = options.events ?? motionEvents;
    this.reducedMotion = options.reducedMotion ?? false;
    this.progress = new ProgressValue(0, this.owner);
  }

  get state() {
    return this.stateValue;
  }

  get inputOwner() {
    return this.input.owner;
  }

  /** Whether tick() must be driven (charging or restoring). */
  get needsTick() {
    return this.stateValue === "charging" || this.stateValue === "restoring";
  }

  get isDisabled() {
    return this.disabled;
  }

  onStateChange(listener: (state: HoldState) => void): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  /** Start (or resume) charging. Returns false when the press is rejected. */
  press(source: InputSource): boolean {
    if (this.stateValue === "disposed" || this.disabled) return false;
    if (this.stateValue === "completed") return false; // persistent create: already complete, no second completion
    if (this.stateValue === "charging" || this.stateValue === "active") {
      // Already pressed: a repeat by the owner is a no-op; any other input is rejected (counted).
      this.input.acquire(source);
      return false;
    }
    if (!this.input.acquire(source)) return false;
    // idle or restoring: continue from the current progress (no jump to zero)
    this.elapsed = this.progress.value * this.policy.chargeMs;
    this.nextMilestone = this.policy.milestonesMs.findIndex((ms) => ms > this.elapsed);
    if (this.nextMilestone < 0) this.nextMilestone = this.policy.milestonesMs.length;
    this.events.emit("hold-started", this.owner, `${this.mode} by ${describeInput(source)}`, this.progress.value);
    this.setState("charging");
    return true;
  }

  /** Release by the owning input. Releases by any other input are ignored. */
  release(source: InputSource): boolean {
    if (!this.input.release(source)) return false;
    if (this.stateValue === "charging" || this.stateValue === "active") this.beginRestore();
    // completed (create): ownership is cleared, the committed state stays
    return true;
  }

  /** Interrupt the interaction. Unfinished and temporary states restore; a completed create stays. */
  cancel(reason: HoldCancelReason): void {
    if (this.stateValue === "disposed") return;
    this.input.clear();
    if (this.stateValue === "charging" || this.stateValue === "active") {
      this.lastCancelReason = reason;
      this.setState("interrupted");
      this.events.emit("hold-interrupted", this.owner, reason, this.progress.value);
      this.beginRestore();
    }
  }

  /** Advance time. Only state changes driven by time happen here. */
  tick(dtMs: number): void {
    if (!(dtMs > 0) || !this.needsTick) return;
    const step = Math.min(dtMs, this.policy.maxStepMs);
    if (this.stateValue === "charging") {
      this.elapsed = Math.min(this.policy.chargeMs, this.elapsed + step);
      while (this.nextMilestone < this.policy.milestonesMs.length && this.elapsed >= this.policy.milestonesMs[this.nextMilestone]) {
        this.events.emit("hold-milestone", this.owner, `${this.policy.milestonesMs[this.nextMilestone]}ms`, this.elapsed / this.policy.chargeMs);
        this.nextMilestone += 1;
      }
      this.progress.set(this.elapsed / this.policy.chargeMs);
      if (this.elapsed >= this.policy.chargeMs) this.complete();
      return;
    }
    // restoring
    const full = this.reducedMotion ? 0 : this.policy.restoreFullMs;
    const next = full === 0 ? 0 : this.progress.value - step / full;
    this.progress.set(next);
    if (this.progress.value <= 0) {
      this.events.emit("hold-restored", this.owner, this.mode, 0);
      this.setState("idle");
    }
  }

  /** Explicit reset of a completed create (scene re-entry, diagnostics). Not triggered by release. */
  reset(): void {
    if (this.stateValue === "completed") this.beginRestore();
  }

  /**
   * Accessible alternative without continuous pressure: shows the completed state directly
   * (create: commits; decode/transform: shows the temporary state until `endAlternative()`).
   */
  showCompletedWithoutHold(): void {
    if (this.stateValue === "disposed" || this.disabled || this.stateValue === "completed" || this.stateValue === "active") return;
    this.input.clear();
    this.progress.set(1);
    this.elapsed = this.policy.chargeMs;
    this.complete();
  }

  /** Ends a temporary state opened by the accessible alternative. */
  endAlternative(): void {
    if (this.stateValue === "active" && this.input.owner === null) this.beginRestore();
  }

  setReducedMotion(reduced: boolean): void {
    if (reduced === this.reducedMotion) return;
    this.reducedMotion = reduced;
    this.cancel("reduced-motion-changed");
  }

  setDisabled(disabled: boolean): void {
    this.disabled = disabled;
    if (disabled) this.cancel("disabled");
  }

  dispose(): void {
    if (this.stateValue === "disposed") return;
    this.input.clear();
    this.setState("disposed");
    this.stateListeners.clear();
    this.progress.dispose();
  }

  private complete() {
    this.completions += 1;
    if (this.policy.completion === "persistent") {
      this.events.emit("hold-completed", this.owner, `${this.mode}: persistent`, 1);
      this.setState("completed");
      return;
    }
    this.events.emit("hold-completed", this.owner, `${this.mode}: temporary`, 1);
    this.setState("active");
  }

  private beginRestore() {
    if (this.progress.value <= 0) {
      this.setState("idle");
      return;
    }
    this.events.emit("hold-restore-started", this.owner, this.mode, this.progress.value);
    this.setState("restoring");
    if (this.reducedMotion) this.tick(1); // reduced motion: restore immediately (no animated reversal)
  }

  private setState(state: HoldState) {
    if (state === this.stateValue) return;
    this.stateValue = state;
    for (const listener of [...this.stateListeners]) listener(state);
  }
}
