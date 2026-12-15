// Application Quality Engine instance (Phase 02.5). Imported by the lazy renderer runtime and the
// diagnostics laboratories only. One controller, one sampler (fed by the renderer's single frame
// loop), one persisted preference. No new frame loop, timer or listener per scene.

import { QualityController } from "./controller";
import { FrameSampler } from "./sampler";
import { initialTier, isSoftwareRendererString, readSignals } from "./signals";
import { readPreference, writePreference, type PreferenceState } from "./preferences";
import type { QualityPreference } from "./profiles";

export const qualitySignals = readSignals();
const start = initialTier(qualitySignals);
export const qualityController = new QualityController(start);
export const frameSampler = new FrameSampler();
let preferenceState: PreferenceState = readPreference();

qualityController.setPreference(preferenceState.preference);
qualityController.setSignals({ saveData: qualitySignals.saveData, reducedMotion: qualitySignals.reducedMotion });
frameSampler.onWindow((window) => qualityController.observe(window));

if (typeof window !== "undefined" && window.matchMedia) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", () => qualityController.setSignals({ reducedMotion: query.matches }));
}

export function setQualityPreference(preference: QualityPreference) {
  const persistence = writePreference(preference);
  preferenceState = { preference, persistence, recoveredFromInvalid: false };
  qualityController.setPreference(preference);
}

export const getPreferenceState = () => preferenceState;

/** Called by the renderer with its backend string (read locally, never transmitted). */
export function reportRendererBackend(renderer: string) {
  const software = isSoftwareRendererString(renderer);
  qualitySignals.softwareRenderer = software;
  qualityController.setSignals({ softwareRenderer: software });
}
