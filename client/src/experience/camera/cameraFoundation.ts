// Shared camera foundation (Phase 02.3).
//
// The renderer owns exactly one perspective camera (React Three Fiber's default camera).
// Scenes never create or replace it; they declare SceneCameraRequirements, which are applied
// when the scene activates and reset to the default when it exits. Viewport changes update
// the aspect ratio and projection.
//
// Coordinate conventions (three.js): right-handed, +Y up, the default camera looks down −Z
// from +Z towards the origin. One unit is an abstract scene unit (treat it as one metre).
// Diagnostic scenes keep their content within about ±3 units of the origin, so conservative
// near/far planes (0.1 / 100) give ample depth precision.
//
// Not implemented here (future Motion/Camera Engine, Phase 02.4+): camera paths, fly-throughs,
// orbit, parallax, scroll- or GSAP-driven camera animation.

import type { PerspectiveCamera } from "three";
import type { SceneCameraRequirements } from "../scenes/contracts";

export interface CameraSpec {
  fov: number;
  near: number;
  far: number;
  position: readonly [number, number, number];
  target: readonly [number, number, number];
}

export const DEFAULT_CAMERA: Readonly<CameraSpec> = Object.freeze({
  fov: 45,
  near: 0.1,
  far: 100,
  position: Object.freeze([0, 0, 6]) as readonly [number, number, number],
  target: Object.freeze([0, 0, 0]) as readonly [number, number, number],
});

const isFiniteTriple = (value: readonly number[] | undefined): value is readonly [number, number, number] =>
  Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);

/** Merge scene requirements over the default, rejecting invalid values. */
export function resolveCamera(requirements?: SceneCameraRequirements): CameraSpec {
  const fov = requirements?.fov;
  const near = requirements?.near;
  const far = requirements?.far;
  const resolved: CameraSpec = {
    fov: fov !== undefined && fov > 1 && fov < 179 ? fov : DEFAULT_CAMERA.fov,
    near: near !== undefined && near > 0 ? near : DEFAULT_CAMERA.near,
    far: far !== undefined && far > 0 ? far : DEFAULT_CAMERA.far,
    position: isFiniteTriple(requirements?.position) ? requirements.position : DEFAULT_CAMERA.position,
    target: isFiniteTriple(requirements?.target) ? requirements.target : DEFAULT_CAMERA.target,
  };
  if (resolved.far <= resolved.near) {
    resolved.near = DEFAULT_CAMERA.near;
    resolved.far = DEFAULT_CAMERA.far;
  }
  return resolved;
}

/** Apply a camera spec to the shared camera. */
export function applyCamera(camera: PerspectiveCamera, spec: CameraSpec): void {
  camera.fov = spec.fov;
  camera.near = spec.near;
  camera.far = spec.far;
  camera.position.set(spec.position[0], spec.position[1], spec.position[2]);
  camera.lookAt(spec.target[0], spec.target[1], spec.target[2]);
  camera.updateProjectionMatrix();
}

/** Safe state when no scene is active: the default camera. */
export function resetCamera(camera: PerspectiveCamera): void {
  applyCamera(camera, DEFAULT_CAMERA);
}

/** Update the aspect ratio for a viewport; ignores empty sizes (hidden or collapsed host). */
export function updateCameraAspect(camera: PerspectiveCamera, width: number, height: number): boolean {
  if (!(width > 0 && height > 0)) return false;
  const aspect = width / height;
  if (camera.aspect === aspect) return false;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  return true;
}
