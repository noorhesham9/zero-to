// Lazy boundary of the cinematic runtime (Phase 02.3).
//
// This is the only reference from the initial bundle to the renderer runtime chunk, which
// contains three.js, React Three Fiber, the Scene Director and the shared Canvas. The chunk is
// requested only when a registered scene is requested for the current route (activation policy
// in SHARED-CANVAS-ARCHITECTURE.md). A failed import is not cached, so an explicit retry can
// request it again.

import type { RendererRuntimeModule } from "./RendererRuntime";

let pending: Promise<RendererRuntimeModule> | null = null;

export function loadRendererRuntime(): Promise<RendererRuntimeModule> {
  if (!pending) {
    pending = import("./RendererRuntime").catch((error: unknown) => {
      pending = null;
      throw error;
    });
  }
  return pending;
}
