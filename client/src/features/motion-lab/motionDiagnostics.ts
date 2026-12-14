// Motion lab diagnostics API (Phase 02.4, development and diagnostics builds only).
// Exposed as window.__ZERO_TO_MOTION__ for the browser tests. Never part of the production build.

import { motionScheduler, gsapActiveAnimations } from "../../experience/motion/gsapRuntime";
import { motionRegistry } from "../../experience/motion/MotionScope";
import { motionOwnership } from "../../experience/motion/ownership";
import { motionEvents } from "../../experience/motion/events";
import { activeScrollTriggers } from "../../experience/motion/scroll";
import { motionChannels, compositionPoseStore } from "../../experience/diagnostics/motionChannels";

export const MOTION_GLOBAL = "__ZERO_TO_MOTION__";

type LabApi = Record<string, unknown>;
const labs: Record<string, LabApi> = {};

export function registerLabApi(name: string, api: LabApi): () => void {
  labs[name] = api;
  return () => {
    if (labs[name] === api) delete labs[name];
  };
}

export function motionStats() {
  return {
    scheduler: motionScheduler.stats(),
    liveTimelines: motionRegistry.liveTimelines(),
    activeTimelines: motionRegistry.activeTimelines(),
    liveScopes: motionRegistry.liveScopes(),
    scopeOwners: motionRegistry.scopeOwners(),
    gsapActiveAnimations: gsapActiveAnimations(),
    scrollTriggers: activeScrollTriggers(),
    pinSpacers: document.querySelectorAll(".pin-spacer").length,
    ownershipClaims: motionOwnership.size,
    eventListeners: motionEvents.listenerCount,
    channelListeners: Object.fromEntries(Object.entries(motionChannels).map(([key, channel]) => [key, channel.listenerCount])),
    poseListeners: compositionPoseStore.listenerCount(),
    channels: Object.fromEntries(Object.entries(motionChannels).map(([key, channel]) => [key, channel.value])),
  };
}

export function installMotionGlobal() {
  (window as unknown as Record<string, unknown>)[MOTION_GLOBAL] = {
    labs,
    stats: motionStats,
    events: () => motionEvents.log.slice(),
  };
}
