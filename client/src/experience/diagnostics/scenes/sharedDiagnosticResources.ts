// Shared resources of the diagnostic scenes (Phase 02.3): one ring geometry and one material
// used by Diagnostic Scenes A and B. They are reference counted, so replacing A with B never
// disposes them, and they are disposed when neither scene holds a lease.

import { DoubleSide, MeshBasicMaterial, RingGeometry } from "three";
import type { ResourceScope, SharedResourceRegistry } from "../../resources/ResourceScope";

export const SHARED_RING_GEOMETRY = "diagnostic/ring-geometry";
export const SHARED_RING_MATERIAL = "diagnostic/ring-material";

export function acquireSharedRing(resources: ResourceScope, shared: SharedResourceRegistry) {
  const geometry = resources.lease(shared.acquire(SHARED_RING_GEOMETRY, () => new RingGeometry(2.3, 2.38, 96), "geometry"));
  const material = resources.lease(
    shared.acquire(SHARED_RING_MATERIAL, () => new MeshBasicMaterial({ color: "#F5F4F0", side: DoubleSide }), "material"),
  );
  return { geometry, material };
}
