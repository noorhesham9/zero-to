// Keeps a VariantSlot on the effective quality tier for the lifetime of a scene request (Phase 02.6,
// Gate C). The subscription starts BEFORE the first load: a tier change that happens while the scene
// is still preparing (or waiting in a transition) must not be lost, otherwise the scene commits a
// stale variant and keeps it until the next change. Resolves when the latest requested variant has
// settled; later changes swap atomically through the slot.

import type { VariantSlot, SlotValue } from "../assets/VariantSlot";
import type { ResourceScope } from "../resources/ResourceScope";
import type { QualityController } from "./controller";

type QualitySource = Pick<QualityController, "getSnapshot" | "subscribe">;

export async function bindSlotToQuality<T>(slot: VariantSlot<T>, resources: ResourceScope, quality: QualitySource): Promise<SlotValue<T> | null> {
  const follow = () => slot.setTier(quality.getSnapshot().profile.assetTier);
  resources.onDispose(quality.subscribe(() => void follow()), "subscription");
  await follow();
  return slot.settled();
}
