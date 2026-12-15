import type { RouteSceneHandle } from "../../experience/scenes/contracts";
import { DIAGNOSTIC_SCENES } from "../../experience/diagnostics/diagnosticScenes";

// Asset lab route → scene (Phase 02.5, development and diagnostics builds only).
export const ASSET_LABS: Readonly<Record<string, string | null>> = {
  assets: DIAGNOSTIC_SCENES.assets,
  quality: DIAGNOSTIC_SCENES.assets,
  integrated: DIAGNOSTIC_SCENES.assetComposition,
  // No scene: the asset and quality panels work without a renderer (DOM-only).
  dom: null,
};

export const assetLabHandle: RouteSceneHandle = {
  scene: (params) => ASSET_LABS[params.lab ?? "assets"] ?? null,
};
