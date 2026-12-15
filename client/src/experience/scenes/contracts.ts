// Typed scene contract (Phase 02.3).
//
// A scene is split into three parts that match React Three Fiber's declarative model:
//
//   SceneDefinition  registry entry: stable id + lazy module loader (no three.js code)
//   SceneModule      the lazily loaded module; prepare() does all asynchronous work
//                    (geometry, materials, textures) and returns a PreparedScene
//   PreparedScene    the activated scene: a declarative R3F View plus optional synchronous
//                    enter / update / exit hooks and its camera and frame-mode requirements
//
// The Scene Director (SceneDirector.ts) owns the lifecycle:
//   load → prepare → enter → active (update per frame) → exit → dispose,
// with cancel at any point before activation. Everything a scene allocates goes through its
// ResourceScope, which the director disposes exactly once (resources/ResourceScope.ts).
//
// This file is type-only and imports nothing at runtime, so it costs nothing in the initial
// bundle. Scene modules themselves are loaded only when a scene is requested.

import type { ComponentType } from "react";
import type { ResourceScope, SharedResourceRegistry } from "../resources/ResourceScope";
import type { SceneAssets } from "../assets/AssetManager";
import type { QualityTier } from "../quality/profiles";

/** Stable internal scene identifier, independent of marketing titles. */
export type SceneId = string;

/** Future integration categories. Only "diagnostic" scenes exist in Phase 02.3. */
export type SceneKind = "diagnostic" | "hero" | "work-gallery" | "campaign-world" | "services" | "about" | "contact";

/** Registry entry. Loading the module must be the only side effect of load(). */
export interface SceneDefinition {
  id: SceneId;
  kind: SceneKind;
  /** Human-readable label for diagnostics only; never shown as content. */
  label: string;
  load: () => Promise<SceneModule>;
}

/** Camera needs declared by a scene; the renderer owns the actual camera (camera/cameraFoundation.ts). */
export interface SceneCameraRequirements {
  fov?: number;
  near?: number;
  far?: number;
  position?: readonly [number, number, number];
  target?: readonly [number, number, number];
}

/**
 * "demand": render only after invalidation (static scenes, the default).
 * "continuous": the scene needs a frame every display refresh while active, visible and when
 * reduced motion is not requested. It is reverted automatically when the scene exits.
 */
export type SceneFrameMode = "demand" | "continuous";

export interface ScenePreparationContext {
  id: SceneId;
  /** Aborted when the request is superseded, the context is lost or the renderer shuts down. */
  signal: AbortSignal;
  /** Owned resources of this request. Disposed by the director, also when the request is cancelled. */
  resources: ResourceScope;
  /** Resources shared between scenes, reference counted. Leases are released with `resources`. */
  shared: SharedResourceRegistry;
  /** True when the user asked for reduced motion; scenes must then provide a static composition. */
  reducedMotion: boolean;
  /**
   * Phase 02.5: managed assets. Every lease is released with `resources` (exit, cancellation,
   * failure, late result, context loss). Absent when the director runs without an Asset Manager.
   */
  assets?: SceneAssets;
  /** Phase 02.5: effective quality tier when preparation started (variants follow it). */
  qualityTier?: QualityTier;
}

export interface SceneActivationContext {
  id: SceneId;
  /** Request one new frame (demand rendering). */
  invalidate: () => void;
  reducedMotion: boolean;
}

export interface SceneFrameContext {
  /** Seconds since the previous rendered frame. */
  delta: number;
  /** Seconds since the renderer clock started. */
  elapsed: number;
  invalidate: () => void;
}

export type SceneExitReason = "replaced" | "cleared" | "failed" | "context-lost" | "shutdown";

/** Props given to a scene's declarative view. */
export interface SceneViewProps {
  reducedMotion: boolean;
}

export interface PreparedScene {
  /** Declarative React Three Fiber content. Rendered only while the scene is active. */
  View: ComponentType<SceneViewProps>;
  camera?: SceneCameraRequirements;
  frameMode?: SceneFrameMode;
  /** Synchronous. Asynchronous work belongs in prepare(). Throwing fails the activation. */
  enter?: (context: SceneActivationContext) => void;
  /** Called once per rendered frame while active. Must not set React state. */
  update?: (context: SceneFrameContext) => void;
  /** Synchronous; called once when the scene stops being active. */
  exit?: (reason: SceneExitReason) => void;
  /** Optional extra cleanup that is not a ResourceScope resource. Must be idempotent. */
  dispose?: () => void;
}

export interface SceneModule {
  prepare: (context: ScenePreparationContext) => Promise<PreparedScene>;
}

/**
 * Route integration: a route declares its scene through React Router's `handle`.
 * Routes without a handle (every public route in Phase 02.3) are DOM-only.
 */
export interface RouteSceneHandle {
  scene?: SceneId | ((params: Readonly<Record<string, string | undefined>>) => SceneId | null);
}
