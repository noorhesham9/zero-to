// Scene Director (Phase 02.3).
//
// Coordinates which scene is requested, loading, preparing and active. It has no three.js or
// React dependency; the renderer runtime connects it to the shared Canvas through hooks.
//
// Guarantees (tested in tests/unit/scene-director.test.ts and in the browser):
//   - at most one active scene; at most one pending request
//   - latest request wins: every request gets a monotonic generation token, and after every
//     await the director checks that the token is still current. A superseded request is
//     cancelled (its AbortSignal fires, its ResourceScope is disposed and closed) and its late
//     result, if any, is disposed and never activated
//   - the same scene requested again while pending or active is de-duplicated
//   - a failed preparation or activation leaves no active scene and no leaked resources; the
//     DOM is unaffected. A failed scene is not retried automatically.
//   - suspend() (WebGL context loss) cancels pending work and releases the active scene; resume()
//     prepares only the latest requested scene
//   - shutdown() is final and idempotent
//
// Replacement policy: the previous scene stays visible while the next one loads and prepares.
// It is retired only when the next scene commits, so there is never a blank frame between two
// successful scenes. When the next scene fails, the previous one is retired too, because it no
// longer matches the request (the canvas then shows nothing; the DOM is complete).
//
// Transitions (Phase 02.4): an optional SceneTransitionDriver runs an "out" phase after the next
// scene is prepared and before it commits (the outgoing scene is still active, so the transition
// never runs against disposed resources), and an "in" phase after the commit. Both receive the
// request's AbortSignal: a newer request, context loss or shutdown cancels them, and a cancelled
// "out" phase never commits. A driver error that is not a cancellation falls back to a cut.
//
// Disposal timing: while a view is attached (the R3F stage), retired scenes are disposed only
// after the view confirms it no longer renders them (viewCommitted()). Disposing GPU resources
// that a mounted mesh still references would make three.js upload them again on the next frame.

import { ResourceScope, SharedResourceRegistry, resourceLedger, sharedResources, type ResourceLedger } from "../resources/ResourceScope";
import type { PreparedScene, SceneDefinition, SceneExitReason, SceneId } from "./contracts";
import { UnknownSceneError, type SceneRegistry } from "./SceneRegistry";
import type { AssetManager } from "../assets/AssetManager";
import type { QualityTier } from "../quality/profiles";

export type DirectorStatus =
  | "idle"
  | "loading"
  | "preparing"
  | "transitioning"
  | "entering"
  | "active"
  | "failed"
  | "suspended"
  | "shutdown";

export type CancellationReason = "superseded" | "cleared" | "suspended" | "shutdown";

export interface DirectorSnapshot {
  status: DirectorStatus;
  /** Latest requested scene (null = DOM-only). Kept while suspended. */
  requestedId: SceneId | null;
  pendingId: SceneId | null;
  activeId: SceneId | null;
  /** Token of the active scene, changes on every activation (also of the same id). */
  activeToken: number | null;
  failedId: SceneId | null;
  error: string | null;
  generation: number;
  /** The running technical transition, if any. */
  transition: { phase: TransitionPhase; fromId: SceneId | null; toId: SceneId; token: number } | null;
}

export type TransitionPhase = "out" | "in";

export interface TransitionContext {
  phase: TransitionPhase;
  fromId: SceneId | null;
  toId: SceneId;
  /** The request token: a transition belongs to exactly one director request. */
  token: number;
  /** Aborted when the request is superseded, the context is lost or the director shuts down. */
  signal: AbortSignal;
}

export interface SceneTransitionDriver {
  run(context: TransitionContext): Promise<void>;
}

export type DirectorEventType =
  | "request"
  | "dedupe"
  | "load-start"
  | "load-end"
  | "prepare-start"
  | "prepare-end"
  | "cancel"
  | "discard-late"
  | "enter"
  | "active"
  | "exit"
  | "dispose"
  | "fail"
  | "suspend"
  | "resume"
  | "transition-start"
  | "transition-end"
  | "transition-cancel"
  | "shutdown"
  | "ignored";

export interface DirectorEvent {
  type: DirectorEventType;
  sceneId: SceneId | null;
  token: number;
  detail?: string;
}

export interface ActiveScene {
  id: SceneId;
  token: number;
  prepared: PreparedScene;
}

export interface DirectorHooks {
  /** A scene became active: apply its camera and frame mode, request a frame. */
  onActivate?: (scene: ActiveScene) => void;
  /** The active scene stopped being active (before its disposal). */
  onDeactivate?: (scene: ActiveScene, reason: SceneExitReason) => void;
  invalidate?: () => void;
  isReducedMotion?: () => boolean;
}

export interface SceneDirectorOptions {
  registry: SceneRegistry;
  hooks?: DirectorHooks;
  ledger?: ResourceLedger;
  shared?: SharedResourceRegistry;
  /** Lifecycle events, for diagnostics. Must not throw. */
  onEvent?: (event: DirectorEvent) => void;
  /** Phase 02.5: Asset Manager given to scene preparation (leases bound to the request scope). */
  assets?: AssetManager;
  /** Phase 02.5: current effective quality tier. */
  qualityTier?: () => QualityTier;
  /**
   * Upper limit for loading and preparing one scene, whatever it waits for (module, assets, GPU). Above
   * the asset limits, so a stalled asset normally reports itself first (AssetManager AssetTimeouts).
   */
  prepareTimeoutMs?: number;
}

export const DEFAULT_PREPARE_TIMEOUT_MS = 120_000;

interface PendingRequest {
  id: SceneId;
  token: number;
  controller: AbortController;
  scope: ResourceScope;
  /** Limits loading and preparation; cleared once the scene is prepared or the request ends. */
  timer?: ReturnType<typeof setTimeout>;
}

interface ActiveEntry extends ActiveScene {
  scope: ResourceScope;
}

const errorMessage = (error: unknown) => (error instanceof Error ? `${error.name}: ${error.message}` : String(error));

export class SceneDirector {
  private status: DirectorStatus = "idle";
  private requestedId: SceneId | null = null;
  private pending: PendingRequest | null = null;
  private active: ActiveEntry | null = null;
  private failedId: SceneId | null = null;
  private error: string | null = null;
  private generation = 0;
  private viewAttached = false;
  private transitionDriver: SceneTransitionDriver | null = null;
  private transition: DirectorSnapshot["transition"] = null;
  private inPhase: AbortController | null = null;
  private readonly retired: ActiveEntry[] = [];
  private readonly listeners = new Set<() => void>();
  private snapshot: DirectorSnapshot;
  private readonly registry: SceneRegistry;
  private readonly hooks: DirectorHooks;
  private readonly ledger: ResourceLedger;
  private readonly shared: SharedResourceRegistry;
  private readonly onEvent?: (event: DirectorEvent) => void;
  private readonly assets?: AssetManager;
  private readonly qualityTier: () => QualityTier;
  private readonly prepareTimeoutMs: number;

  constructor(options: SceneDirectorOptions) {
    this.registry = options.registry;
    this.hooks = options.hooks ?? {};
    this.ledger = options.ledger ?? resourceLedger;
    this.shared = options.shared ?? sharedResources;
    this.assets = options.assets;
    this.qualityTier = options.qualityTier ?? (() => "high");
    this.prepareTimeoutMs = options.prepareTimeoutMs ?? DEFAULT_PREPARE_TIMEOUT_MS;
    this.onEvent = options.onEvent;
    this.snapshot = this.buildSnapshot();
  }

  // ----- public API -------------------------------------------------------------------------

  /** Request a scene, or null for DOM-only. Safe to call repeatedly with the same value. */
  request(id: SceneId | null): void {
    if (this.status === "shutdown") {
      this.log("ignored", id, "director is shut down");
      return;
    }
    this.log("request", id);
    this.requestedId = id;

    if (this.status === "suspended") {
      // Nothing is prepared while the context is lost; resume() prepares the latest request.
      this.cancelPending("suspended");
      this.emit();
      return;
    }

    if (id === null) {
      this.abortInPhase("cleared");
      this.cancelPending("cleared");
      this.retireActive("cleared");
      this.failedId = null;
      this.error = null;
      this.setStatus("idle");
      return;
    }

    if (this.pending?.id === id) {
      this.log("dedupe", id, "already pending");
      return;
    }
    if (this.active?.id === id) {
      if (this.pending) {
        // Returning to the scene that is still active: drop the superseded request.
        this.cancelPending("superseded");
        this.setStatus("active");
      } else {
        this.log("dedupe", id, "already active");
      }
      return;
    }
    if (!this.pending && this.status === "failed" && this.failedId === id) {
      // No automatic retry of a failed scene (no uncontrolled retry loops).
      this.log("dedupe", id, "already failed; use retryFailed()");
      return;
    }

    this.cancelPending("superseded");
    this.start(id);
  }

  /** Explicitly retry the failed scene, if it is still the requested one. */
  retryFailed(): void {
    if (this.status !== "failed" || this.failedId === null || this.failedId !== this.requestedId) return;
    const id = this.failedId;
    this.failedId = null;
    this.error = null;
    this.start(id);
  }

  /** WebGL context lost: cancel pending work and release the active scene's GPU resources. */
  suspend(detail = "context lost"): void {
    if (this.status === "shutdown" || this.status === "suspended") return;
    this.log("suspend", this.requestedId, detail);
    this.abortInPhase("suspended");
    this.cancelPending("suspended");
    this.retireActive("context-lost", true);
    this.setStatus("suspended");
  }

  /** Context restored: prepare only the latest requested scene. */
  resume(): void {
    if (this.status !== "suspended") return;
    this.log("resume", this.requestedId);
    this.failedId = null;
    this.error = null;
    this.setStatus("idle");
    if (this.requestedId !== null) this.start(this.requestedId);
  }

  /** Final shutdown. Idempotent. Further requests are ignored. */
  shutdown(): void {
    if (this.status === "shutdown") return;
    this.log("shutdown", this.active?.id ?? null);
    this.abortInPhase("shutdown");
    this.cancelPending("shutdown");
    this.viewAttached = false;
    this.retireActive("shutdown", true);
    this.flushRetired();
    this.setStatus("shutdown");
  }

  /** Install (or remove with null) the technical transition driver. */
  setTransitionDriver(driver: SceneTransitionDriver | null): void {
    this.transitionDriver = driver;
  }

  /** Called by the view that renders the active scene. Returns a detach function. */
  attachView(): () => void {
    this.viewAttached = true;
    return () => {
      this.viewAttached = false;
      this.flushRetired();
    };
  }

  /** The view has committed a render without the retired scenes: dispose them now. */
  viewCommitted(): void {
    this.flushRetired();
  }

  getActive(): ActiveScene | null {
    return this.active ? { id: this.active.id, token: this.active.token, prepared: this.active.prepared } : null;
  }

  getSnapshot = (): DirectorSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  // ----- lifecycle --------------------------------------------------------------------------

  private start(id: SceneId) {
    const token = ++this.generation;
    const definition = this.registry.get(id);
    if (!definition) {
      this.retireActive("failed");
      this.fail(id, token, new UnknownSceneError(id));
      return;
    }
    this.abortInPhase("superseded");
    const pending: PendingRequest = {
      id,
      token,
      controller: new AbortController(),
      scope: new ResourceScope(`scene:${id}#${token}`, this.ledger),
    };
    this.pending = pending;
    this.failedId = null;
    this.error = null;
    this.setStatus("loading");
    pending.timer = setTimeout(() => this.expire(pending), this.prepareTimeoutMs);
    void this.run(definition, pending);
  }

  /** Preparation took too long: end the request like a failure. Its late result is discarded by run(). */
  private expire(pending: PendingRequest) {
    if (!this.isCurrent(pending)) return;
    pending.controller.abort();
    pending.scope.dispose();
    this.pending = null;
    this.retireActive("failed");
    this.fail(pending.id, pending.token, new Error(`Scene was not prepared within ${this.prepareTimeoutMs} ms`));
  }

  private isCurrent(pending: PendingRequest) {
    return this.pending === pending && this.status !== "shutdown" && this.status !== "suspended";
  }

  private async run(definition: SceneDefinition, pending: PendingRequest) {
    const { id, token } = pending;
    let prepared: PreparedScene | null = null;
    try {
      this.log("load-start", id, undefined, token);
      // Module imports cannot be aborted; a superseded import is simply ignored when it settles.
      const module = await definition.load();
      this.log("load-end", id, undefined, token);
      if (!this.isCurrent(pending)) {
        this.discard(pending, null, "module loaded after cancellation");
        return;
      }

      this.setStatus("preparing");
      this.log("prepare-start", id, undefined, token);
      prepared = await module.prepare({
        id,
        signal: pending.controller.signal,
        resources: pending.scope,
        shared: this.shared,
        reducedMotion: this.hooks.isReducedMotion?.() ?? false,
        assets: this.assets?.forScope(pending.scope, pending.controller.signal, this.qualityTier),
        qualityTier: this.qualityTier(),
      });
      clearTimeout(pending.timer);
      this.log("prepare-end", id, undefined, token);
      if (!this.isCurrent(pending)) {
        this.discard(pending, prepared, "prepared after cancellation");
        return;
      }

      const from = this.active;
      if (this.transitionDriver && from) {
        this.transition = { phase: "out", fromId: from.id, toId: id, token };
        this.setStatus("transitioning");
        this.log("transition-start", id, `out from ${from.id}`, token);
        try {
          await this.transitionDriver.run({ phase: "out", fromId: from.id, toId: id, token, signal: pending.controller.signal });
        } catch (error) {
          if (this.isCurrent(pending)) this.log("fail", id, `transition out: ${errorMessage(error)} (cut instead)`, token);
        }
        if (this.transition?.token === token) this.transition = null;
        if (!this.isCurrent(pending)) {
          this.log("transition-cancel", id, "superseded during out phase", token);
          this.discard(pending, prepared, "transition cancelled before commit");
          return;
        }
      }

      this.setStatus("entering");
      try {
        prepared.enter?.({
          id,
          invalidate: () => this.hooks.invalidate?.(),
          reducedMotion: this.hooks.isReducedMotion?.() ?? false,
        });
      } catch (error) {
        this.disposeResult(pending.scope, prepared);
        this.pending = null;
        this.retireActive("failed");
        this.fail(id, token, error);
        return;
      }
      this.log("enter", id, undefined, token);
      const fromId = this.active?.id ?? null;
      this.commit(pending, prepared);
      this.startInPhase(fromId, id, token);
    } catch (error) {
      clearTimeout(pending.timer);
      if (!this.isCurrent(pending)) {
        // A cancelled request may reject (for example with an AbortError). That is expected.
        this.discard(pending, prepared, `settled after cancellation: ${errorMessage(error)}`);
        return;
      }
      this.disposeResult(pending.scope, prepared);
      this.pending = null;
      this.retireActive("failed");
      this.fail(id, token, error);
    }
  }

  private commit(pending: PendingRequest, prepared: PreparedScene) {
    const previous = this.active;
    this.pending = null;
    if (previous) this.retire(previous, "replaced");
    this.active = { id: pending.id, token: pending.token, prepared, scope: pending.scope };
    this.setStatus("active");
    this.log("active", pending.id, undefined, pending.token);
    try {
      this.hooks.onActivate?.(this.getActive() as ActiveScene);
    } catch (error) {
      this.log("fail", pending.id, `onActivate: ${errorMessage(error)}`, pending.token);
    }
    this.hooks.invalidate?.();
  }

  private startInPhase(fromId: SceneId | null, toId: SceneId, token: number) {
    const driver = this.transitionDriver;
    if (!driver || fromId === null) return;
    const controller = new AbortController();
    this.inPhase = controller;
    this.transition = { phase: "in", fromId, toId, token };
    this.emit();
    driver.run({ phase: "in", fromId, toId, token, signal: controller.signal }).then(
      () => this.endInPhase(controller, token, "transition-end"),
      () => this.endInPhase(controller, token, controller.signal.aborted ? "transition-cancel" : "transition-end"),
    );
  }

  private endInPhase(controller: AbortController, token: number, type: "transition-end" | "transition-cancel") {
    if (this.inPhase === controller) this.inPhase = null;
    if (this.transition?.token === token && this.transition.phase === "in") {
      this.transition = null;
      this.emit();
    }
    this.log(type, this.active?.id ?? null, "in phase", token);
  }

  private abortInPhase(reason: string) {
    const controller = this.inPhase;
    if (!controller) return;
    this.inPhase = null;
    controller.abort(reason);
    if (this.transition?.phase === "in") this.transition = null;
  }

  private fail(id: SceneId, token: number, error: unknown) {
    this.failedId = id;
    this.error = errorMessage(error);
    this.log("fail", id, this.error, token);
    this.setStatus("failed");
  }

  private cancelPending(reason: CancellationReason) {
    const pending = this.pending;
    if (!pending) return;
    this.pending = null;
    clearTimeout(pending.timer);
    this.log("cancel", pending.id, reason, pending.token);
    pending.controller.abort(reason);
    if (this.transition?.token === pending.token) this.transition = null;
    // Close the scope now: anything the cancelled prepare() allocates later is disposed at once.
    pending.scope.dispose();
    if (this.active && this.status !== "suspended" && this.status !== "shutdown") this.status = "active";
  }

  private discard(pending: PendingRequest, prepared: PreparedScene | null, detail: string) {
    this.log("discard-late", pending.id, detail, pending.token);
    this.disposeResult(pending.scope, prepared);
  }

  private disposeResult(scope: ResourceScope, prepared: PreparedScene | null) {
    try {
      prepared?.dispose?.();
    } catch {
      this.ledger.disposalErrors += 1;
    }
    scope.dispose();
  }

  private retireActive(reason: SceneExitReason, immediate = false) {
    const active = this.active;
    if (!active) return;
    this.retire(active, reason);
    if (immediate) this.flushRetired();
  }

  private retire(entry: ActiveEntry, reason: SceneExitReason) {
    if (this.active === entry) this.active = null;
    try {
      entry.prepared.exit?.(reason);
    } catch {
      this.ledger.disposalErrors += 1;
    }
    this.log("exit", entry.id, reason, entry.token);
    try {
      this.hooks.onDeactivate?.(entry, reason);
    } catch {
      /* diagnostics only */
    }
    this.retired.push(entry);
    if (!this.viewAttached) this.flushRetired();
  }

  private flushRetired() {
    while (this.retired.length > 0) {
      const entry = this.retired.shift() as ActiveEntry;
      this.disposeResult(entry.scope, entry.prepared);
      this.log("dispose", entry.id, undefined, entry.token);
    }
  }

  // ----- state publication ------------------------------------------------------------------

  private setStatus(status: DirectorStatus) {
    this.status = status;
    this.emit();
  }

  private emit() {
    this.snapshot = this.buildSnapshot();
    for (const listener of this.listeners) listener();
  }

  private buildSnapshot(): DirectorSnapshot {
    return Object.freeze({
      status: this.status,
      requestedId: this.requestedId,
      pendingId: this.pending?.id ?? null,
      activeId: this.active?.id ?? null,
      activeToken: this.active?.token ?? null,
      failedId: this.failedId,
      error: this.error,
      generation: this.generation,
      transition: this.transition ? { ...this.transition } : null,
    });
  }

  private log(type: DirectorEventType, sceneId: SceneId | null, detail?: string, token = this.generation) {
    try {
      this.onEvent?.({ type, sceneId, token, detail });
    } catch {
      /* diagnostics must never break the lifecycle */
    }
  }
}
