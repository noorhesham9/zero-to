// Diagnostic Scene H — hybrid composition object (Phase 02.4).
// TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.
// A real sphere whose transform comes from the shared composition pose (the same pose that drives
// the DOM masks). Sphere silhouettes project to circles, which keeps the CSS mask exact.

import { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { MeshStandardMaterial, SphereGeometry, type Mesh } from "three";
import type { SceneModule } from "../../scenes/contracts";
import { COMPOSITION_CAMERA, compositionPoseStore } from "../motionChannels";

export const diagnosticCompositionScene: SceneModule = {
  async prepare({ resources }) {
    const geometry = resources.own(new SphereGeometry(1, 64, 32), "geometry");
    const material = resources.own(new MeshStandardMaterial({ color: "#3155FF", roughness: 0.35, metalness: 0.1 }), "material");
    function View() {
      const sphere = useRef<Mesh>(null);
      const invalidate = useThree((state) => state.invalidate);
      useLayoutEffect(
        () =>
          compositionPoseStore.subscribe((pose) => {
            if (!sphere.current) return;
            sphere.current.position.set(pose.center[0], pose.center[1], pose.center[2]);
            sphere.current.scale.setScalar(pose.worldRadius);
            invalidate();
          }),
        [invalidate],
      );
      return (
        <>
          <ambientLight intensity={0.9} />
          <directionalLight position={[-3, 4, 6]} intensity={2.4} />
          <mesh ref={sphere} geometry={geometry} material={material} scale={0.001} dispose={null} />
        </>
      );
    }
    return {
      camera: { fov: COMPOSITION_CAMERA.fov, position: [0, 0, COMPOSITION_CAMERA.distance], target: [0, 0, 0] },
      frameMode: "demand",
      View,
    };
  },
};
