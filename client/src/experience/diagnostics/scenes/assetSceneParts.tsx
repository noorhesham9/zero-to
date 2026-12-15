// Shared parts of the diagnostic asset scenes (Phase 02.5).
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useThree } from "@react-three/fiber";
import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, type Mesh, type Texture } from "three";
import type { VariantSlot } from "../../assets/VariantSlot";
import type { LoadedEnvironment, LoadedModel, LoadedPoster } from "../../assets/values";
import { assetManager } from "../../assets/assetRuntime";
import { qualityController } from "../../quality/qualityRuntime";
import { DIAG_ASSETS } from "../diagnosticAssets";
import { assetSceneInfo, labEnvironment, labGpuLoad, updateSceneInfo } from "../assetLabState";

/** Renders the current variant of the marker slot: a model instance or the Lite poster. */
type MarkerView =
  | { kind: "model"; instance: ReturnType<LoadedModel["instantiate"]>; triangles: number; variantId: string }
  | { kind: "poster"; geometry: PlaneGeometry; material: MeshBasicMaterial; variantId: string };

/**
 * Renders the current variant of the marker slot: a model instance or the Lite poster. The instance
 * is created in a layout effect (not during render), so React re-renders can never leak one.
 */
export function MarkerVariant({ slot, map, metalness = 0.85, roughness = 0.18 }: { slot: VariantSlot<LoadedModel | LoadedPoster>; map?: Texture | null; metalness?: number; roughness?: number }) {
  const current = useSyncExternalStore(slot.subscribe, slot.getSnapshot);
  const invalidate = useThree((state) => state.invalidate);
  const [view, setView] = useState<MarkerView | null>(null);

  useLayoutEffect(() => {
    if (!current) return;
    const value = current.value;
    let next: MarkerView;
    if (value.kind === "model") {
      const instance = value.instantiate({ uniqueMaterials: true });
      instance.object.traverse((child) => {
        const mesh = child as Mesh;
        if (!mesh.isMesh) return;
        const material = mesh.material as MeshStandardMaterial;
        material.metalness = metalness;
        material.roughness = roughness;
        if (map) {
          material.map = map;
          material.color.set("#ffffff");
        }
        material.needsUpdate = true;
      });
      next = { kind: "model", instance, triangles: value.stats.triangles, variantId: current.variantId };
    } else {
      next = { kind: "poster", geometry: new PlaneGeometry(2, 2), material: new MeshBasicMaterial({ map: value.texture, transparent: true, side: DoubleSide }), variantId: current.variantId };
    }
    setView(next);
    return () => {
      if (next.kind === "model") next.instance.dispose();
      else {
        next.geometry.dispose();
        next.material.dispose(); // the poster texture belongs to the asset entry
      }
    };
  }, [current, map, metalness, roughness]);

  // The view now draws `current`: retired variant leases may be released (atomic swap).
  useLayoutEffect(() => {
    if (!current || !view || view.variantId !== current.variantId) return;
    slot.commit();
    const info = assetSceneInfo.get();
    updateSceneInfo({
      markerVariant: current.variantId,
      markerKind: current.value.kind,
      markerTriangles: view.kind === "model" ? view.triangles : null,
      commits: (info?.commits ?? 0) + 1,
    });
    invalidate();
  }, [current, slot, view, invalidate]);

  if (!view) return null;
  if (view.kind === "model") return <primitive object={view.instance.object} dispose={null} />;
  return <mesh geometry={view.geometry} material={view.material} dispose={null} />;
}

/**
 * Optional HDR environment: a lease held while mounted, applied as scene.environment only when the
 * effective quality allows reflections and Save-Data is off. Never blocks scene readiness.
 */
export function OptionalEnvironment() {
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  const choice = useSyncExternalStore(labEnvironment.subscribe, labEnvironment.get);
  const quality = useSyncExternalStore(qualityController.subscribe, qualityController.getSnapshot);
  const allowed = quality.profile.environmentReflections && !quality.dataSaver;
  useEffect(() => {
    if (choice === "off") return void updateSceneInfo({ environment: "none", environmentGeneration: null });
    if (quality.dataSaver) return void updateSceneInfo({ environment: "deferred-save-data" });
    if (!allowed) return void updateSceneInfo({ environment: "disabled-by-quality" });
    // One variant (the HDR): the lease does not depend on the asset tier, so ordinary quality
    // changes between High and Ultra keep it (no re-acquire, no aborted transfer).
    const handle = assetManager.acquire<LoadedEnvironment>(choice === "studio" ? DIAG_ASSETS.studio : DIAG_ASSETS.invalidHdr, { consumer: "scene:environment" });
    let live = true;
    updateSceneInfo({ environment: "loading" });
    handle.ready.then(
      (environment) => {
        if (!live) return;
        scene.environment = environment.texture;
        updateSceneInfo({ environment: "applied", environmentGeneration: environment.generation });
        invalidate();
      },
      () => {
        if (live) updateSceneInfo({ environment: "failed", environmentGeneration: null });
        invalidate();
      },
    );
    return () => {
      live = false;
      if (scene.environment) scene.environment = null;
      handle.release();
      invalidate();
    };
  }, [choice, allowed, quality.dataSaver, scene, invalidate]);
  return null;
}

const LOAD_VERTEX = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const LOAD_FRAGMENT = `
uniform float iterations;
varying vec2 vUv;
void main() {
  vec2 p = vUv;
  float acc = 0.0;
  for (int i = 0; i < 4096; i++) {
    if (float(i) >= iterations) break;
    p = fract(p * 1.731 + vec2(0.137, 0.271));
    acc += sin(p.x * 12.9898 + p.y * 78.233);
  }
  gl_FragColor = vec4(vec3(0.03 + 0.0001 * acc), 0.02);
}`;

/** Diagnostic GPU load: a transparent full-view plane whose fragment cost scales with pixels. */
export function GpuLoad() {
  const iterations = useSyncExternalStore(labGpuLoad.subscribe, labGpuLoad.get);
  const material = useMemo(() => new ShaderMaterial({ vertexShader: LOAD_VERTEX, fragmentShader: LOAD_FRAGMENT, uniforms: { iterations: { value: 0 } }, transparent: true, depthWrite: false }), []);
  const geometry = useMemo(() => new PlaneGeometry(40, 40), []);
  useEffect(() => () => {
    material.dispose();
    geometry.dispose();
  }, [material, geometry]);
  material.uniforms.iterations.value = iterations;
  if (iterations <= 0) return null;
  return <mesh geometry={geometry} material={material} position={[0, 0, -2]} renderOrder={-1} dispose={null} />;
}
