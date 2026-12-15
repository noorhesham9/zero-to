// Experience quality preference (Phase 02.5): "auto" or a manual tier, persisted in localStorage.
// Invalid stored values fall back to "auto"; when storage is unavailable (privacy mode, blocked) the
// preference lives in memory for the session and `persistence` reports it.
// No Service Worker, IndexedDB or cookie is used.

import { isQualityTier, type QualityPreference } from "./profiles";

export const PREFERENCE_KEY = "zero-to.experience.quality.v1";

export interface PreferenceState {
  preference: QualityPreference;
  persistence: "stored" | "default" | "memory-only";
  /** A stored value existed but was invalid and was ignored. */
  recoveredFromInvalid: boolean;
}

function storage(): Storage | null {
  try {
    const store = window.localStorage;
    const probe = `${PREFERENCE_KEY}:probe`;
    store.setItem(probe, "1");
    store.removeItem(probe);
    return store;
  } catch {
    return null;
  }
}

export const isQualityPreference = (value: unknown): value is QualityPreference => value === "auto" || isQualityTier(value);

export function readPreference(): PreferenceState {
  if (typeof window === "undefined") return { preference: "auto", persistence: "memory-only", recoveredFromInvalid: false };
  const store = storage();
  if (!store) return { preference: "auto", persistence: "memory-only", recoveredFromInvalid: false };
  const raw = store.getItem(PREFERENCE_KEY);
  if (raw === null) return { preference: "auto", persistence: "default", recoveredFromInvalid: false };
  if (isQualityPreference(raw)) return { preference: raw, persistence: "stored", recoveredFromInvalid: false };
  try {
    store.removeItem(PREFERENCE_KEY);
  } catch {
    // ignore
  }
  return { preference: "auto", persistence: "default", recoveredFromInvalid: true };
}

export function writePreference(preference: QualityPreference): PreferenceState["persistence"] {
  if (!isQualityPreference(preference)) throw new TypeError(`Invalid quality preference: ${String(preference)}`);
  const store = typeof window === "undefined" ? null : storage();
  if (!store) return "memory-only";
  try {
    if (preference === "auto") store.removeItem(PREFERENCE_KEY);
    else store.setItem(PREFERENCE_KEY, preference);
    return preference === "auto" ? "default" : "stored";
  } catch {
    return "memory-only";
  }
}
