// Diagnostic Scene I — managed assets (Phase 02.5).
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.
//
// Everything visible is a real loaded file: the marker GLB (variant chosen by the effective quality
// tier, swapped atomically), the glTF cube whose buffer and albedo texture are external files, a
// plane textured with the KTX2 (Basis UASTC) pattern, and the optional studio HDR environment
// (PMREM on the shared renderer) reflected by the metallic marker. Preparation waits only for the
// REQUIRED assets; the environment never blocks readiness.

import { Group, MeshBasicMaterial, PlaneGeometry } from "three";
import type { SceneModule } from "../../scenes/contracts";
import { VariantSlot } from "../../assets/VariantSlot";
import { assetManager } from "../../assets/assetRuntime";
import type { LoadedModel, LoadedPoster, LoadedTexture } from "../../assets/values";
import { qualityController } from "../../quality/qualityRuntime";
import { DIAG_ASSETS } from "../diagnosticAssets";
import { assetSceneInfo, labVariantSlots } from "../assetLabState";
import { GpuLoad, MarkerVariant, OptionalEnvironment } from "./assetSceneParts";

export const diagnosticAssetScene: SceneModule = {
  async prepare({ id, assets, resources, qualityTier }) {
    if (!assets) throw new Error("Asset Manager unavailable");
    const assetTier = () => qualityController.getSnapshot().profile.assetTier;
    const slot = new VariantSlot<LoadedModel | LoadedPoster>(assetManager, DIAG_ASSETS.marker, { consumer: `${id}:marker`, priority: 1 });
    resources.onDispose(() => slot.dispose(), "subscription");
    labVariantSlots.set(id, slot);
    resources.onDispose(() => labVariantSlots.delete(id), "subscription");
    const patternHandle = assets.acquire<LoadedTexture>(DIAG_ASSETS.patternKtx2);
    const [cube, pattern] = await Promise.all([
      assets.load<LoadedModel | LoadedPoster>(DIAG_ASSETS.externalCube),
      patternHandle.ready,
      slot.setTier(qualityTier ?? assetTier()),
    ]);
    if (!slot.value) throw new Error(`Marker unavailable: ${slot.stats.lastError ?? "unknown"}`);
    // Quality changes swap the marker variant atomically while the scene stays active.
    resources.onDispose(qualityController.subscribe(() => void slot.setTier(assetTier())), "subscription");

    const cubeInstance = cube.kind === "model" ? cube.instantiate() : null;
    if (cubeInstance) resources.onDispose(() => cubeInstance.dispose(), "object");
    const planeGeometry = resources.own(new PlaneGeometry(1.7, 1.7), "geometry");
    // Compressed textures cannot be flipped on upload (flipY is ignored for them): KTX2 follows the
    // glTF convention (first row = top, v grows downwards). PlaneGeometry has v growing upwards, so
    // its v coordinate is mirrored here to show the image upright.
    const uv = planeGeometry.getAttribute("uv");
    for (let index = 0; index < uv.count; index += 1) uv.setY(index, 1 - uv.getY(index));
    uv.needsUpdate = true;
    // Shares the KTX2 texture (owned by the asset entry, released with the scene's lease).
    const planeMaterial = resources.own(new MeshBasicMaterial({ map: pattern.texture }), "material");
    const markerGroup = new Group();
    const cubeGroup = new Group();
    if (cubeInstance) cubeGroup.add(cubeInstance.object);
    assetSceneInfo.set({
      scene: id,
      markerVariant: null,
      markerKind: null,
      markerTriangles: null,
      patternAsset: patternHandle.resolvedId(),
      patternFormat: pattern.format,
      environment: "none",
      environmentGeneration: null,
      instances: cubeInstance ? 1 : 0,
      commits: 0,
    });

    function View() {
      return (
        <>
          <ambientLight intensity={0.35} />
          <directionalLight position={[3, 4, 5]} intensity={1.6} />
          <OptionalEnvironment />
          <GpuLoad />
          <primitive object={markerGroup} position={[-2.1, 0, 0]} dispose={null}>
            <MarkerVariant slot={slot} />
          </primitive>
          <primitive object={cubeGroup} position={[0, 0, 0]} scale={1.3} dispose={null} />
          <mesh geometry={planeGeometry} material={planeMaterial} position={[2.1, 0, 0]} dispose={null} />
        </>
      );
    }

    return {
      camera: { fov: 40, position: [0, 0, 8], target: [0, 0, 0] },
      frameMode: "continuous",
      View,
      update: ({ delta }) => {
        markerGroup.rotation.y += delta * 0.6;
        cubeGroup.rotation.x += delta * 0.35;
        cubeGroup.rotation.y += delta * 0.5;
      },
      exit: () => {
        if (assetSceneInfo.get()?.scene === id) assetSceneInfo.set(null);
      },
    };
  },
};

