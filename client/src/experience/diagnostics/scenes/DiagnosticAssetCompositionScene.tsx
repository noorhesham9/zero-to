// Diagnostic Scene J — hybrid composition with a managed model (Phase 02.5).
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.
//
// Same pose contract as Scene H (Phase 02.4), but the sphere is the loaded marker GLB (an icosphere
// of radius 1, so the circular silhouette mask stays exact) textured with the KTX2 pattern, with its
// variant following the effective quality tier. In Lite the poster variant is shown and the lab
// switches the composition to its readable DOM mode.

import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Group } from "three";
import type { SceneModule } from "../../scenes/contracts";
import { VariantSlot } from "../../assets/VariantSlot";
import { assetManager } from "../../assets/assetRuntime";
import type { LoadedModel, LoadedPoster, LoadedTexture } from "../../assets/values";
import { qualityController } from "../../quality/qualityRuntime";
import { DIAG_ASSETS } from "../diagnosticAssets";
import { COMPOSITION_CAMERA, compositionPoseStore } from "../motionChannels";
import { assetSceneInfo, labVariantSlots } from "../assetLabState";
import { MarkerVariant, OptionalEnvironment } from "./assetSceneParts";

export const diagnosticAssetCompositionScene: SceneModule = {
  async prepare({ id, assets, resources, qualityTier }) {
    if (!assets) throw new Error("Asset Manager unavailable");
    const assetTier = () => qualityController.getSnapshot().profile.assetTier;
    const slot = new VariantSlot<LoadedModel | LoadedPoster>(assetManager, DIAG_ASSETS.marker, { consumer: `${id}:marker`, priority: 1 });
    resources.onDispose(() => slot.dispose(), "subscription");
    labVariantSlots.set(id, slot);
    resources.onDispose(() => labVariantSlots.delete(id), "subscription");
    const patternHandle = assets.acquire<LoadedTexture>(DIAG_ASSETS.patternKtx2);
    const [pattern] = await Promise.all([patternHandle.ready, slot.setTier(qualityTier ?? assetTier())]);
    if (!slot.value) throw new Error(`Marker unavailable: ${slot.stats.lastError ?? "unknown"}`);
    resources.onDispose(qualityController.subscribe(() => void slot.setTier(assetTier())), "subscription");
    const holder = new Group();
    holder.scale.setScalar(0.001);
    assetSceneInfo.set({
      scene: id,
      markerVariant: null,
      markerKind: null,
      markerTriangles: null,
      patternAsset: patternHandle.resolvedId(),
      patternFormat: pattern.format,
      environment: "none",
      environmentGeneration: null,
      instances: 0,
      commits: 0,
    });

    function View() {
      const invalidate = useThree((state) => state.invalidate);
      useLayoutEffect(
        () =>
          compositionPoseStore.subscribe((pose) => {
            holder.position.set(pose.center[0], pose.center[1], pose.center[2]);
            holder.scale.setScalar(pose.worldRadius);
            invalidate();
          }),
        [invalidate],
      );
      return (
        <>
          <ambientLight intensity={0.8} />
          <directionalLight position={[-3, 4, 6]} intensity={2.2} />
          <OptionalEnvironment />
          <primitive object={holder} dispose={null}>
            <MarkerVariant slot={slot} map={pattern.texture} metalness={0.35} roughness={0.4} />
          </primitive>
        </>
      );
    }
    return {
      camera: { fov: COMPOSITION_CAMERA.fov, position: [0, 0, COMPOSITION_CAMERA.distance], target: [0, 0, 0] },
      frameMode: "demand",
      View,
      exit: () => {
        if (assetSceneInfo.get()?.scene === id) assetSceneInfo.set(null);
      },
    };
  },
};
