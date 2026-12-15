// Conservative capability and preference signals (Phase 02.5).
//
// Only advisory browser hints are read, locally, once, and never sent anywhere (no fingerprinting,
// no analytics). Device type does not decide quality (Master Specification): the starting tier is
// deliberately moderate and the frame-time controller moves it from real measurements.

import { cheaperOf, type QualityTier } from "./profiles";

export interface QualitySignals {
  saveData: boolean;
  /** navigator.connection.effectiveType, when exposed ("4g", "3g", ...). */
  effectiveType: string | null;
  reducedMotion: boolean;
  hardwareConcurrency: number | null;
  deviceMemoryGb: number | null;
  devicePixelRatio: number;
  coarsePointer: boolean;
  /** Set by the renderer once it knows its backend: SwiftShader / llvmpipe / software. */
  softwareRenderer: boolean | null;
}

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

export function readSignals(): QualitySignals {
  if (typeof window === "undefined") {
    return { saveData: false, effectiveType: null, reducedMotion: false, hardwareConcurrency: null, deviceMemoryGb: null, devicePixelRatio: 1, coarsePointer: false, softwareRenderer: null };
  }
  const nav = navigator as Navigator & { connection?: NetworkInformationLike; deviceMemory?: number };
  return {
    saveData: nav.connection?.saveData === true,
    effectiveType: nav.connection?.effectiveType ?? null,
    reducedMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
    hardwareConcurrency: typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : null,
    deviceMemoryGb: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
    devicePixelRatio: window.devicePixelRatio || 1,
    coarsePointer: window.matchMedia?.("(pointer: coarse)").matches ?? false,
    softwareRenderer: null,
  };
}

/** Renderer strings of known software rasterizers (read locally from the shared context). */
export const isSoftwareRendererString = (renderer: string) => /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i.test(renderer);

/**
 * Starting tier before any frame is measured. Moderate on purpose ("high"), lowered only by explicit
 * constrained signals. "ultra" is reached only through measured headroom.
 */
export function initialTier(signals: QualitySignals): { tier: QualityTier; reasons: string[] } {
  let tier: QualityTier = "high";
  const reasons: string[] = ["start: high (moderate default, refined by measurement)"];
  const constrainedCpu = signals.hardwareConcurrency !== null && signals.hardwareConcurrency <= 4;
  const constrainedMemory = signals.deviceMemoryGb !== null && signals.deviceMemoryGb <= 4;
  if (constrainedCpu || constrainedMemory) {
    tier = cheaperOf(tier, "balanced");
    reasons.push(`advisory hint: ${constrainedCpu ? `${signals.hardwareConcurrency} logical cores` : ""}${constrainedCpu && constrainedMemory ? ", " : ""}${constrainedMemory ? `${signals.deviceMemoryGb} GB device memory` : ""}`);
  }
  if (signals.effectiveType === "2g" || signals.effectiveType === "slow-2g") {
    tier = cheaperOf(tier, "lite");
    reasons.push(`network hint: ${signals.effectiveType}`);
  }
  return { tier, reasons };
}
