// Loaded asset values (Phase 02.5). Type-only: no runtime cost.
//
// Models are TEMPLATES: the cached scene graph is never attached to a scene. Consumers call
// instantiate(), which returns an independent Object3D hierarchy that SHARES geometry, materials and
// textures with the template (cheap, and safe because shared resources are disposed only when the
// asset entry is disposed). Pass { uniqueMaterials: true } when an instance must animate its own
// material parameters; those cloned materials belong to the instance and are disposed with it.

import type { CompressedTexture, Object3D, Texture } from "three";

export interface ModelInstance {
  readonly object: Object3D;
  /** Detaches the instance and disposes its unique materials. Never disposes shared resources. Idempotent. */
  dispose(): void;
}

export interface LoadedModel {
  kind: "model";
  template: Object3D;
  instantiate(options?: { uniqueMaterials?: boolean }): ModelInstance;
  stats: { meshes: number; geometries: number; materials: number; textures: number; triangles: number; vertices: number };
}

/** Lite variant of a model: a flat poster image. */
export interface LoadedPoster {
  kind: "poster";
  texture: Texture;
  width: number;
  height: number;
}

export interface LoadedTexture {
  kind: "texture";
  texture: Texture | CompressedTexture;
  compressed: boolean;
  /** GPU format actually used (transcoded target for KTX2). */
  format: string;
  width: number;
  height: number;
  mipLevels: number;
}

export interface LoadedEnvironment {
  kind: "environment";
  /** PMREM-prefiltered cube UV texture for scene.environment / material.envMap. */
  readonly texture: Texture;
  width: number;
  height: number;
  generation: number;
}

export interface LoadedImage {
  kind: "image";
  bitmap: ImageBitmap;
  width: number;
  height: number;
}

export type LoadedAssetValue = LoadedModel | LoadedPoster | LoadedTexture | LoadedEnvironment | LoadedImage;
