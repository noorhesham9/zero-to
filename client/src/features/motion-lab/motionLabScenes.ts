import type { RouteSceneHandle } from "../../experience/scenes/contracts";
import { DIAGNOSTIC_SCENES } from "../../experience/diagnostics/diagnosticScenes";

// Motion lab route → scene (Phase 02.4, development and diagnostics builds only).
export const MOTION_LABS: Readonly<Record<string, string | null>> = {
  unified: DIAGNOSTIC_SCENES.motion,
  // DOM-only motion: no scene, so no renderer and no canvas.
  dom: null,
  scroll: DIAGNOSTIC_SCENES.motion,
  hold: DIAGNOSTIC_SCENES.motion,
  composition: DIAGNOSTIC_SCENES.composition,
  ownership: DIAGNOSTIC_SCENES.motion,
  "transition-a": DIAGNOSTIC_SCENES.geometry,
  "transition-b": DIAGNOSTIC_SCENES.replacement,
  "transition-c": DIAGNOSTIC_SCENES.controlled,
};

export const motionLabHandle: RouteSceneHandle = {
  scene: (params) => MOTION_LABS[params.lab ?? "unified"] ?? null,
};
