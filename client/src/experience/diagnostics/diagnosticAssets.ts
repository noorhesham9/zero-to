// Diagnostic asset registrations (Phase 02.5). DEVELOPMENT AND DIAGNOSTICS BUILDS ONLY.
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.
//
// Every file below was generated from code by scripts/generate-diagnostic-assets.mjs (sizes and
// hashes come from its manifest, measured, never estimated), except the WebP sample, which is an
// existing repository file used only to verify WebP decoding.

import manifest from "../../../diagnostics-assets/manifest.json";
import { assetRegistry } from "../assets/assetRuntime";
import type { AssetDefinition, AssetProvenance } from "../assets/contracts";

type ManifestFile = { bytes: number; sha256: string; triangles?: number; vertices?: number; width?: number; height?: number; levels?: number };
const files = manifest.files as Record<string, ManifestFile>;
const base = `${import.meta.env.BASE_URL}__diagnostics-assets/`;
const file = (path: string) => ({ url: base + path, bytes: files[path].bytes, sha256: files[path].sha256 });

const generated: AssetProvenance = {
  source: manifest.generator,
  licence: manifest.licence,
  owner: manifest.owner,
  reviewStatus: "diagnostic",
  editableSource: "client/scripts/generate-diagnostic-assets.mjs",
};

export const DIAG_ASSETS = {
  marker: "diag/marker",
  externalCube: "diag/external-cube",
  missingDependency: "diag/missing-dependency",
  invalidModel: "diag/invalid-model",
  patternKtx2: "diag/pattern-ktx2",
  patternPng: "diag/pattern-png",
  corruptedKtx2: "diag/corrupted-ktx2",
  studio: "diag/studio-hdr",
  invalidHdr: "diag/invalid-hdr",
  posterImage: "diag/poster-image",
  webpSample: "diag/webp-sample",
} as const;

const common = { version: "1", cache: "retain", origin: "diagnostic", provenance: generated } as const;

export const DIAGNOSTIC_ASSET_DEFINITIONS: AssetDefinition[] = [
  {
    ...common,
    id: DIAG_ASSETS.marker,
    family: "model",
    label: "Marker icosphere (quality variants)",
    priority: 1,
    required: true,
    instancing: "clone",
    variants: [
      { id: "ultra", format: "glb", tiers: ["ultra"], ...file("models/marker-ultra.glb"), triangles: files["models/marker-ultra.glb"].triangles, vertices: files["models/marker-ultra.glb"].vertices },
      { id: "high", format: "glb", tiers: ["high"], ...file("models/marker-high.glb"), triangles: files["models/marker-high.glb"].triangles, vertices: files["models/marker-high.glb"].vertices },
      { id: "balanced", format: "glb", tiers: ["balanced"], ...file("models/marker-balanced.glb"), triangles: files["models/marker-balanced.glb"].triangles, vertices: files["models/marker-balanced.glb"].vertices },
      { id: "lite-poster", format: "poster", tiers: ["lite"], ...file("models/marker-poster.png"), width: 128, height: 128 },
    ],
  },
  {
    ...common,
    id: DIAG_ASSETS.externalCube,
    family: "model",
    label: "glTF cube with external buffer and texture",
    priority: 2,
    required: true,
    instancing: "clone",
    variants: [{ id: "gltf", format: "gltf", tiers: ["ultra", "high", "balanced", "lite"], ...file("models/marker-external.gltf"), externalResources: ["marker-external.bin", "marker-external-albedo.png"] }],
  },
  {
    ...common,
    id: DIAG_ASSETS.missingDependency,
    family: "model",
    label: "glTF whose external buffer does not exist",
    priority: 3,
    required: false,
    instancing: "clone",
    fallback: DIAG_ASSETS.marker,
    variants: [{ id: "gltf", format: "gltf", tiers: ["ultra", "high", "balanced", "lite"], ...file("models/missing-dependency.gltf") }],
  },
  {
    ...common,
    id: DIAG_ASSETS.invalidModel,
    family: "model",
    label: "Corrupt GLB",
    priority: 3,
    required: false,
    instancing: "clone",
    fallback: DIAG_ASSETS.marker,
    variants: [{ id: "glb", format: "glb", tiers: ["ultra", "high", "balanced", "lite"], ...file("models/invalid.glb") }],
  },
  {
    ...common,
    id: DIAG_ASSETS.patternPng,
    family: "texture",
    label: "Pattern (ordinary PNG fallback)",
    priority: 2,
    required: true,
    role: "base-color",
    variants: [{ id: "png", format: "png", tiers: ["ultra", "high", "balanced", "lite"], ...file("textures/pattern.png"), width: 64, height: 64 }],
  },
  {
    ...common,
    id: DIAG_ASSETS.patternKtx2,
    family: "texture",
    label: "Pattern (KTX2 / Basis UASTC)",
    priority: 2,
    required: true,
    role: "base-color",
    fallback: DIAG_ASSETS.patternPng,
    variants: [{ id: "ktx2", format: "ktx2", tiers: ["ultra", "high", "balanced", "lite"], ...file("textures/pattern.ktx2"), width: 64, height: 64, mipLevels: files["textures/pattern.ktx2"].levels, basis: "uastc" }],
  },
  {
    ...common,
    id: DIAG_ASSETS.corruptedKtx2,
    family: "texture",
    label: "Truncated KTX2",
    priority: 3,
    required: false,
    role: "base-color",
    fallback: DIAG_ASSETS.patternPng,
    variants: [{ id: "ktx2", format: "ktx2", tiers: ["ultra", "high", "balanced", "lite"], ...file("textures/corrupted.ktx2") }],
  },
  {
    ...common,
    id: DIAG_ASSETS.studio,
    family: "environment",
    label: "Studio HDR environment",
    priority: 3,
    required: false,
    mapping: "equirectangular",
    variants: [{ id: "hdr", format: "hdr", tiers: ["ultra", "high", "balanced", "lite"], ...file("environments/studio.hdr"), width: 64, height: 32 }],
  },
  {
    ...common,
    id: DIAG_ASSETS.invalidHdr,
    family: "environment",
    label: "Invalid HDR",
    priority: 3,
    required: false,
    mapping: "equirectangular",
    variants: [{ id: "hdr", format: "hdr", tiers: ["ultra", "high", "balanced", "lite"], ...file("environments/invalid.hdr") }],
  },
  {
    ...common,
    id: DIAG_ASSETS.posterImage,
    family: "image",
    label: "Poster image (PNG)",
    priority: 0,
    required: true,
    variants: [{ id: "png", format: "png", tiers: ["ultra", "high", "balanced", "lite"], ...file("models/marker-poster.png"), width: 128, height: 128 }],
  },
  {
    id: DIAG_ASSETS.webpSample,
    family: "image",
    version: "1",
    label: "WebP decoding sample",
    priority: 4,
    required: false,
    cache: "release",
    origin: "diagnostic",
    provenance: {
      source: "Existing repository file client/public/project1.webp (inventoried in the Phase 01 asset audit)",
      licence: "As recorded for the existing site media in Phase 01; used here only to verify WebP decoding",
      owner: "ZERO-TO project",
      reviewStatus: "diagnostic",
    },
    variants: [{ id: "webp", format: "webp", tiers: ["ultra", "high", "balanced", "lite"], url: `${import.meta.env.BASE_URL}project1.webp`, bytes: 80418 }],
  },
];

let registered = false;
export function registerDiagnosticAssets() {
  if (registered) return;
  registered = true;
  assetRegistry.ensure(...DIAGNOSTIC_ASSET_DEFINITIONS);
}
