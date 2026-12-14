// Shared progress channels of the motion and composition labs (Phase 02.4, diagnostics only).
// TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.
// Each channel is ONE authoritative progress value; DOM consumers (lab pages) and WebGL consumers
// (diagnostic scenes, in the shared renderer's React tree) both subscribe to it.

import { ProgressValue } from "../motion/progress";
import type { CompositionPose } from "../composition/compositionMath";
import type { CompositionCamera } from "../composition/compositionMath";

export const motionChannels = {
  /** Lab A: unified DOM + 3D motion. */
  unified: new ProgressValue(0, "lab:unified"),
  /** Lab B: native scroll progress of the pinned section. */
  scroll: new ProgressValue(0, "lab:scroll"),
  /** Lab D: hybrid composition. */
  composition: new ProgressValue(0, "lab:composition"),
  /** Lab E: technical transition. */
  transition: new ProgressValue(0, "lab:transition"),
  /** Lab C: hold progress mirrored for the 3D consumer (create mode). */
  hold: new ProgressValue(0, "lab:hold-create"),
  /** Lab E: ambient rotation (owned property demo). */
  ambient: new ProgressValue(0, "lab:ambient"),
};

/** Camera of the composition scene; the DOM masks use the same values. */
export const COMPOSITION_CAMERA: CompositionCamera = Object.freeze({ fov: 40, distance: 8 });

let pose: CompositionPose | null = null;
const poseListeners = new Set<(pose: CompositionPose) => void>();
export const compositionPoseStore = {
  get: () => pose,
  set(next: CompositionPose) {
    pose = next;
    for (const listener of [...poseListeners]) listener(next);
  },
  subscribe(listener: (pose: CompositionPose) => void) {
    poseListeners.add(listener);
    if (pose) listener(pose);
    return () => {
      poseListeners.delete(listener);
    };
  },
  listenerCount: () => poseListeners.size,
};
