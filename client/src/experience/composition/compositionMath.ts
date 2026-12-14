// Hybrid Composition geometry (Phase 02.4). Pure functions shared by the DOM mask consumer and the
// WebGL consumer, so both derive their state from the same normalized progress and the same
// camera: the mask can never disagree with the rendered object. See HYBRID-COMPOSITION-ARCHITECTURE.md.
//
// Camera convention (camera foundation): perspective camera at (0, 0, z) looking at the origin;
// the shared canvas fills the scene host, so canvas pixels = host pixels.

export interface CompositionCamera {
  /** Vertical field of view, degrees. */
  fov: number;
  /** Distance of the camera from the z = 0 plane. */
  distance: number;
}

export interface Viewport {
  width: number;
  height: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface CompositionLayout {
  /** Screen-space path of the object's centre (host coordinates). */
  from: ScreenPoint;
  to: ScreenPoint;
  /** Upward arc at the middle of the path, px. */
  arc: number;
  /** Silhouette radius on screen, px. */
  radius: number;
  camera: CompositionCamera;
  viewport: Viewport;
}

export interface CompositionPose {
  progress: number;
  /** World-space centre (z = 0) and sphere radius. */
  center: [number, number, number];
  worldRadius: number;
  /** Projected silhouette (host px): the mask circle. */
  screen: { x: number; y: number; r: number };
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Host pixel → world point on the z = 0 plane. */
export function screenToWorld(point: ScreenPoint, camera: CompositionCamera, viewport: Viewport): [number, number] {
  const tanHalf = Math.tan(radians(camera.fov) / 2);
  const aspect = viewport.width / viewport.height;
  const ndcX = (point.x / viewport.width) * 2 - 1;
  const ndcY = 1 - (point.y / viewport.height) * 2;
  return [ndcX * tanHalf * aspect * camera.distance, ndcY * tanHalf * camera.distance];
}

/** World point on z = 0 → host pixel. */
export function worldToScreen(x: number, y: number, camera: CompositionCamera, viewport: Viewport): ScreenPoint {
  const tanHalf = Math.tan(radians(camera.fov) / 2);
  const aspect = viewport.width / viewport.height;
  const ndcX = x / (tanHalf * aspect * camera.distance);
  const ndcY = y / (tanHalf * camera.distance);
  return { x: ((ndcX + 1) / 2) * viewport.width, y: ((1 - ndcY) / 2) * viewport.height };
}

/**
 * Sphere radius (world) whose silhouette has the given screen radius when its centre is at
 * distance d: the silhouette half-angle is asin(r / d), projected with the focal length.
 */
export function worldRadiusForScreenRadius(radiusPx: number, camera: CompositionCamera, viewport: Viewport): number {
  const tanHalf = Math.tan(radians(camera.fov) / 2);
  const t = (radiusPx * tanHalf) / (viewport.height / 2);
  return camera.distance * Math.sin(Math.atan(t));
}

/** Silhouette radius (px) of a sphere of world radius r whose centre is at distance d. */
export function screenRadiusForWorldRadius(worldRadius: number, camera: CompositionCamera, viewport: Viewport): number {
  const tanHalf = Math.tan(radians(camera.fov) / 2);
  const ratio = Math.min(0.999, worldRadius / camera.distance);
  return (Math.tan(Math.asin(ratio)) * (viewport.height / 2)) / tanHalf;
}

export function compositionPose(progress: number, layout: CompositionLayout): CompositionPose {
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const screenCenter = {
    x: layout.from.x + (layout.to.x - layout.from.x) * p,
    y: layout.from.y + (layout.to.y - layout.from.y) * p - layout.arc * Math.sin(Math.PI * p),
  };
  const [x, y] = screenToWorld(screenCenter, layout.camera, layout.viewport);
  const worldRadius = worldRadiusForScreenRadius(layout.radius, layout.camera, layout.viewport);
  const back = worldToScreen(x, y, layout.camera, layout.viewport);
  return {
    progress: p,
    center: [x, y, 0],
    worldRadius,
    screen: { x: back.x, y: back.y, r: screenRadiusForWorldRadius(worldRadius, layout.camera, layout.viewport) },
  };
}
