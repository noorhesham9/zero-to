// Truthful aggregate loading progress (Phase 02.5). Pure TypeScript.
//
// A ProgressGroup reports what is actually known about a set of asset leases:
//   items     how many leases are ready / failed / cancelled / pending (always exact)
//   transfer  bytes received and, ONLY when every unfinished transfer declared an uncoded size,
//             the total; otherwise `total` is null and the transfer is indeterminate
//   fraction  bytes fraction when determinate, else null; exactly 1 once every item is ready (then
//             completion is a fact even if a size never was). Never 1 before every item is ready:
//             transfer completion is not readiness (decode and GPU preparation follow), so the
//             group reports `phase` separately ("transferring" → "processing" → "ready").
// Cache hits are ready immediately and add no bytes. Optional leases never block `requiredReady`.

import type { AssetHandle } from "./AssetManager";

export interface ProgressSnapshot {
  items: { total: number; ready: number; failed: number; cancelled: number; pending: number };
  required: { total: number; ready: number };
  transfer: { loaded: number; total: number | null };
  determinate: boolean;
  fraction: number | null;
  phase: "idle" | "waiting" | "transferring" | "processing" | "ready" | "partial" | "failed";
  requiredReady: boolean;
  stages: Record<string, number>;
  fromCache: number;
}

export class ProgressGroup {
  private readonly members: Array<{ handle: AssetHandle; required: boolean }> = [];

  add(handle: AssetHandle, required = handle.progress().required) {
    this.members.push({ handle, required });
    return handle;
  }

  clear() {
    this.members.length = 0;
  }

  snapshot(): ProgressSnapshot {
    const items = { total: this.members.length, ready: 0, failed: 0, cancelled: 0, pending: 0 };
    const required = { total: 0, ready: 0 };
    const stages: Record<string, number> = {};
    let loaded = 0;
    let total: number | null = 0;
    let transferring = false;
    let fromCache = 0;
    for (const { handle, required: isRequired } of this.members) {
      const progress = handle.progress();
      stages[progress.stage] = (stages[progress.stage] ?? 0) + 1;
      if (progress.fromCache) fromCache += 1;
      if (isRequired) required.total += 1;
      if (progress.stage === "ready") {
        items.ready += 1;
        if (isRequired) required.ready += 1;
      } else if (progress.stage === "failed") items.failed += 1;
      else if (progress.stage === "cancelled") items.cancelled += 1;
      else items.pending += 1;
      if (progress.stage === "fetching" || progress.stage === "queued") transferring = true;
      loaded += progress.transfer.loaded;
      if (progress.stage === "ready" && progress.transfer.total === 0) continue;
      if (progress.stage === "queued") total = null;
      else total = total === null || progress.transfer.total === null ? null : total + progress.transfer.total;
    }
    const determinate = total !== null && total > 0;
    const allDone = items.pending === 0;
    const complete = allDone && items.total > 0 && items.ready === items.total;
    const fraction = complete ? 1 : determinate ? Math.min(0.999, loaded / (total as number)) : null;
    let phase: ProgressSnapshot["phase"];
    if (items.total === 0) phase = "idle";
    else if (allDone) phase = items.ready === items.total ? "ready" : items.ready > 0 ? "partial" : "failed";
    else if (transferring) phase = stages.queued === items.pending ? "waiting" : "transferring";
    else phase = "processing";
    return {
      items,
      required,
      transfer: { loaded, total },
      determinate,
      fraction,
      phase,
      requiredReady: required.ready === required.total,
      stages,
      fromCache,
    };
  }
}
