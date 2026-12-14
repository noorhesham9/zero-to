import type { RouteSceneHandle } from "../../experience/scenes/contracts";
import { DIAGNOSTIC_SCENES } from "../../experience/diagnostics/diagnosticScenes";

// Render lab route → scene mapping (Phase 02.3, development and diagnostics builds only).
export const LAB_SCENES: Readonly<Record<string, string | null>> = {
  geometry: DIAGNOSTIC_SCENES.geometry,
  replacement: DIAGNOSTIC_SCENES.replacement,
  controlled: DIAGNOSTIC_SCENES.controlled,
  // A route without a scene: DOM-only.
  none: null,
  // Declared but never registered: also resolves to DOM-only.
  unregistered: "diagnostic/unregistered",
};

export const renderLabHandle: RouteSceneHandle = {
  scene: (params) => LAB_SCENES[params.scene ?? "geometry"] ?? null,
};
