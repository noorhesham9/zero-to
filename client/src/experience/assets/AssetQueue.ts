// Prioritized loading queue (Phase 02.5). Pure TypeScript.
//
// - Bounded concurrency: at most `concurrency` tasks run at once.
// - Priority: lower number first (P00 … P04); ties are first-in, first-out.
// - Fairness: every dispatch ages the tasks still waiting; after `agingStep` dispatches a task is
//   treated as one priority level more urgent, so optional work cannot starve forever.
// - Promotion: a waiting task can be made more urgent (never less) when a consumer needs it sooner.
// - Cancellation: a waiting task is removed; a running task's AbortSignal is aborted and the task
//   itself decides what can stop (a fetch can, a worker decode cannot: see AssetManager).
// - Pause / resume: no new task is dispatched while paused (running tasks continue).

import type { AssetPriority } from "./contracts";

type TaskState = "queued" | "running" | "done" | "cancelled";

interface Task {
  key: string;
  priority: number;
  sequence: number;
  aged: number;
  controller: AbortController;
  state: TaskState;
  run: (signal: AbortSignal) => Promise<void>;
  resolve: () => void;
}

export interface QueueTicket {
  readonly key: string;
  /** Make the task more urgent while it waits. Ignored once it runs or if `priority` is less urgent. */
  promote(priority: AssetPriority): void;
  /** Remove a waiting task or abort a running one. Idempotent. */
  cancel(): void;
  /** Settles when the task finished, failed or was cancelled. Never rejects. */
  readonly settled: Promise<void>;
  state(): TaskState;
}

export interface AssetQueueOptions {
  concurrency?: number;
  /** Dispatches a waiting task must see before it gains one priority level. */
  agingStep?: number;
}

export class AssetQueue {
  readonly concurrency: number;
  private readonly agingStep: number;
  private readonly waiting: Task[] = [];
  private running = 0;
  private sequence = 0;
  private paused = false;
  readonly stats = { dispatched: 0, peakRunning: 0, cancelledWaiting: 0, cancelledRunning: 0, promotions: 0 };
  /** Dispatch order (keys), bounded, for diagnostics and tests. */
  readonly dispatchLog: string[] = [];

  constructor(options: AssetQueueOptions = {}) {
    this.concurrency = Math.max(1, options.concurrency ?? 4);
    this.agingStep = Math.max(1, options.agingStep ?? 8);
  }

  schedule(key: string, priority: AssetPriority, run: (signal: AbortSignal) => Promise<void>): QueueTicket {
    let resolve!: () => void;
    const settled = new Promise<void>((done) => (resolve = done));
    const task: Task = { key, priority, sequence: this.sequence++, aged: 0, controller: new AbortController(), state: "queued", run, resolve };
    this.waiting.push(task);
    queueMicrotask(() => this.pump());
    return {
      key,
      settled,
      state: () => task.state,
      promote: (next) => {
        if (task.state !== "queued" || next >= task.priority) return;
        task.priority = next;
        this.stats.promotions += 1;
      },
      cancel: () => {
        if (task.state === "queued") {
          this.waiting.splice(this.waiting.indexOf(task), 1);
          task.state = "cancelled";
          this.stats.cancelledWaiting += 1;
          task.resolve();
        } else if (task.state === "running" && !task.controller.signal.aborted) {
          this.stats.cancelledRunning += 1;
          task.controller.abort();
        }
      },
    };
  }

  pause() {
    this.paused = true;
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.pump();
  }

  get isPaused() {
    return this.paused;
  }

  snapshot() {
    return {
      waiting: this.waiting.length,
      running: this.running,
      paused: this.paused,
      concurrency: this.concurrency,
      ...this.stats,
      waitingKeys: this.waiting.map((task) => `${task.key}@P${task.priority}`),
    };
  }

  private effective(task: Task) {
    return task.priority - Math.floor(task.aged / this.agingStep);
  }

  private pump() {
    while (!this.paused && this.running < this.concurrency && this.waiting.length > 0) {
      let best = 0;
      for (let index = 1; index < this.waiting.length; index += 1) {
        const candidate = this.waiting[index];
        const current = this.waiting[best];
        const difference = this.effective(candidate) - this.effective(current);
        if (difference < 0 || (difference === 0 && candidate.sequence < current.sequence)) best = index;
      }
      const [task] = this.waiting.splice(best, 1);
      for (const other of this.waiting) other.aged += 1;
      this.start(task);
    }
  }

  private start(task: Task) {
    task.state = "running";
    this.running += 1;
    this.stats.dispatched += 1;
    this.stats.peakRunning = Math.max(this.stats.peakRunning, this.running);
    this.dispatchLog.push(task.key);
    if (this.dispatchLog.length > 500) this.dispatchLog.splice(0, this.dispatchLog.length - 500);
    const finish = () => {
      task.state = task.controller.signal.aborted ? "cancelled" : "done";
      this.running -= 1;
      task.resolve();
      this.pump();
    };
    let result: Promise<void>;
    try {
      result = task.run(task.controller.signal);
    } catch {
      result = Promise.resolve();
    }
    result.then(finish, finish);
  }
}
