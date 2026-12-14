// Diagnostic Scene M — unified motion consumer (Phase 02.4).
// TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.
//
// Consumers of authoritative progress channels, all in one scene:
//   unified    → cube position x, cube scale, camera z, material colour (diagnostic value)
//   scroll     → cube rotation y (scroll lab)
//   hold       → ring scale (hold lab, create mode)
//   ambient    → cube rotation x (ownership lab)
// Scene-owned motion: an entry animation and a slow ambient timeline live in a MotionScope that
// is disposed with the scene's ResourceScope, so leaving the scene kills them (no late writes).
// Every write is followed by ONE invalidate() of the demand renderer; nothing renders when no
// progress changes. Subscriptions end when the view unmounts (scene exit), so a late update can
// never reach a disposed scene.

import { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { BoxGeometry, Color, MeshStandardMaterial, TorusGeometry, MeshBasicMaterial, type Mesh } from "three";
import type { SceneModule } from "../../scenes/contracts";
import { ProgressValue, mix } from "../../motion/progress";
import { MotionScope } from "../../motion/MotionScope";
import { motionChannels } from "../motionChannels";

export const diagnosticMotionScene: SceneModule = {
  async prepare({ id, resources }) {
    const scope = new MotionScope(`scene:${id}`);
    resources.onDispose(() => scope.dispose(), "subscription");
    const entry = new ProgressValue(0, "scene:entry");
    const idle = new ProgressValue(0, "scene:ambient");
    resources.onDispose(() => {
      entry.dispose();
      idle.dispose();
    }, "subscription");
    const CAMERA = { fov: 45, position: [0, 0, 7] as const, target: [0, 0, 0] as const };
    const FROM = new Color("#FF7548");
    const TO = new Color("#C9FF38");
    const geometry = resources.own(new BoxGeometry(1.4, 1.4, 1.4), "geometry");
    const material = resources.own(new MeshStandardMaterial({ color: FROM.clone(), roughness: 0.55 }), "material");
    const ringGeometry = resources.own(new TorusGeometry(0.42, 0.06, 12, 48), "geometry");
    const ringMaterial = resources.own(new MeshBasicMaterial({ color: "#F5F4F0" }), "material");

    function View() {
      const cube = useRef<Mesh>(null);
      const ring = useRef<Mesh>(null);
      const invalidate = useThree((state) => state.invalidate);
      const camera = useThree((state) => state.camera);
      useLayoutEffect(() => {
        const apply = () => {
          const unified = motionChannels.unified.value;
          if (cube.current) {
            cube.current.position.x = mix(-2.2, 2.2, unified);
            cube.current.scale.setScalar(mix(0.7, 1.3, unified) * mix(0.2, 1, entry.value));
            cube.current.position.y = Math.sin(idle.value * Math.PI * 2) * 0.15;
            cube.current.rotation.y = motionChannels.scroll.value * Math.PI * 2;
            cube.current.rotation.x = 0.4 + motionChannels.ambient.value * Math.PI * 2;
          }
          material.color.copy(FROM).lerp(TO, unified);
          camera.position.z = mix(7, 5.6, unified);
          if (ring.current) ring.current.scale.setScalar(mix(0.6, 1.8, motionChannels.hold.value));
          invalidate();
        };
        apply();
        const offs = [motionChannels.unified, motionChannels.scroll, motionChannels.hold, motionChannels.ambient, entry, idle].map((channel) => channel.subscribe(apply));
        // The camera foundation resets the shared camera when the scene is deactivated; the view
        // must not touch it on unmount (the next scene's camera is already applied by then).
        return () => {
          for (const off of offs) off();
        };
      }, [camera, invalidate]);
      return (
        <>
          <ambientLight intensity={0.8} />
          <directionalLight position={[3, 4, 5]} intensity={2.2} />
          <mesh ref={cube} geometry={geometry} material={material} rotation={[0.4, 0.6, 0]} dispose={null} />
          <mesh ref={ring} geometry={ringGeometry} material={ringMaterial} position={[0, -1.9, 0]} dispose={null} />
        </>
      );
    }
    return {
      camera: CAMERA,
      frameMode: "demand",
      View,
      enter: ({ reducedMotion }) => {
        if (reducedMotion) {
          entry.set(1);
          return;
        }
        scope.drive(entry, { from: 0, to: 1, duration: 0.6, ease: "power2.out", label: "scene-entry" });
        scope.drive(idle, { from: 0, to: 1, duration: 3, label: "scene-ambient" });
      },
    };
  },
};
