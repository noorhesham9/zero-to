// Typed asset contracts (Phase 02.5). Type-only module: it costs nothing in any bundle.
//
// A registered asset is one logical resource (for example "the marker model") with one or more
// VARIANTS (files) for different quality tiers. Every family has its own discriminated definition so
// that only metadata that makes sense for it can be declared. Unknown metadata is left undefined:
// definitions never carry invented sizes, licences or statistics (ASSET-REGISTRY-AND-CONTRACTS.md).

import type { QualityTier } from "../quality/profiles";

export type AssetId = string;
export type AssetFamily = "model" | "texture" | "environment" | "image";

/**
 * Loading priority (Master Specification "Loading and performance"):
 *   0 critical shell · 1 intro / hero engine and minimal 3D · 2 next scene near need ·
 *   3 deeper scene modules and detail content · 4 optional (audio, high-quality textures).
 * Lower numbers are dispatched first.
 */
export type AssetPriority = 0 | 1 | 2 | 3 | 4;
export const PRIORITY_LABELS: Readonly<Record<AssetPriority, string>> = {
  0: "P00 critical",
  1: "P01 intro / hero",
  2: "P02 next scene",
  3: "P03 deferred scene",
  4: "P04 optional",
};

/** Physically based texture roles. Colour roles are sRGB; data roles are linear (no colour space). */
export type TextureRole =
  | "base-color"
  | "emissive"
  | "normal"
  | "roughness"
  | "metalness"
  | "ambient-occlusion"
  | "occlusion-roughness-metalness"
  | "displacement"
  | "data";
export const COLOR_TEXTURE_ROLES: readonly TextureRole[] = ["base-color", "emissive"];

/** Where the asset may be used. Diagnostic assets are rejected by a production registry. */
export type AssetOrigin = "diagnostic" | "production";
export type AssetReviewStatus = "diagnostic" | "concept" | "pending-review" | "approved" | "rejected";

export interface AssetProvenance {
  /** How the file came to exist (tool, script, commissioned artist, ...). */
  source: string;
  licence: string;
  owner: string;
  reviewStatus: AssetReviewStatus;
  /** Original editable source location (repository-relative or archive reference), if retained. */
  editableSource?: string;
  notes?: string;
}

/**
 * Cache policy once no consumer holds the asset:
 *   "retain"   stays cached until evicted by the cache budget (LRU) or explicitly
 *   "release"  disposed as soon as the last consumer releases it
 */
export type AssetCachePolicy = "retain" | "release";

export type ModelFormat = "glb" | "gltf";
export type TextureFormat = "ktx2" | "png" | "webp" | "jpeg";
export type EnvironmentFormat = "hdr";
export type ImageFormat = "png" | "webp" | "jpeg" | "avif";

interface VariantBase {
  /** Stable variant id, unique within the asset ("ultra", "lite-poster", ...). */
  id: string;
  /**
   * Site-relative URL ("/__diagnostics-assets/..." or "/assets/..."). Absolute local file paths are
   * rejected by validation: they must never reach a production client.
   */
  url: string;
  /** Tiers this variant is suitable for. */
  tiers: readonly QualityTier[];
  /** Transfer size in bytes, when measured. Never estimated. */
  bytes?: number;
  sha256?: string;
}

export interface ModelVariant extends VariantBase {
  format: ModelFormat | "poster";
  triangles?: number;
  vertices?: number;
  /** Relative external files a .gltf references (informational; the loader reads the file itself). */
  externalResources?: readonly string[];
  width?: number;
  height?: number;
}
export interface TextureVariant extends VariantBase {
  format: TextureFormat;
  width?: number;
  height?: number;
  mipLevels?: number;
  /** For KTX2: the Basis Universal mode (informational). */
  basis?: "uastc" | "etc1s";
}
export interface EnvironmentVariant extends VariantBase {
  format: EnvironmentFormat;
  width?: number;
  height?: number;
}
export interface ImageVariant extends VariantBase {
  format: ImageFormat;
  width?: number;
  height?: number;
}

interface DefinitionBase<F extends AssetFamily, V extends VariantBase> {
  id: AssetId;
  family: F;
  /** Content version. Part of the cache key: a new version never reuses an old cached result. */
  version: string;
  label: string;
  priority: AssetPriority;
  /** Required assets block scene readiness; optional ones never do. */
  required: boolean;
  variants: readonly V[];
  /** Assets that must be ready before this one (acquired and released together). */
  dependencies?: readonly AssetId[];
  /** Asset of the same family used when every variant of this one fails. */
  fallback?: AssetId;
  cache: AssetCachePolicy;
  origin: AssetOrigin;
  provenance: AssetProvenance;
}

export interface ModelAssetDefinition extends DefinitionBase<"model", ModelVariant> {
  /**
   * "clone": consumers receive Object3D clones that share geometry, materials and textures.
   * Skinned or morph-animated models will need SkeletonUtils.clone (not used yet: rejected by validation).
   */
  instancing: "clone";
}
export interface TextureAssetDefinition extends DefinitionBase<"texture", TextureVariant> {
  role: TextureRole;
}
export interface EnvironmentAssetDefinition extends DefinitionBase<"environment", EnvironmentVariant> {
  /** Equirectangular HDR prefiltered with PMREM on the shared renderer. */
  mapping: "equirectangular";
}
export type ImageAssetDefinition = DefinitionBase<"image", ImageVariant>;

export type AssetDefinition = ModelAssetDefinition | TextureAssetDefinition | EnvironmentAssetDefinition | ImageAssetDefinition;
export type AssetVariant = AssetDefinition["variants"][number];

/** Lifecycle stage of one load, reported by progress (ASSET-PRIORITY-QUEUE-AND-REAL-PROGRESS.md). */
export type AssetStage = "queued" | "fetching" | "decoding" | "preparing" | "ready" | "failed" | "cancelled";

export type AssetErrorCode =
  | "unknown-asset"
  | "http"
  | "network"
  | "timeout"
  | "dependency-missing"
  | "decode"
  | "unsupported"
  | "gpu-unavailable"
  | "cancelled"
  | "invalid-definition";

export class AssetLoadError extends Error {
  constructor(
    readonly code: AssetErrorCode,
    message: string,
    readonly detail: { assetId?: AssetId; url?: string; status?: number; retryable?: boolean } = {},
  ) {
    super(message);
    this.name = "AssetLoadError";
  }
}
