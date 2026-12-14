// Diagnostic Scene C — cancellation and failure fixture (Phase 02.3).
// TECHNICAL RENDERING PROTOTYPE — NOT APPROVED V3 ART DIRECTION. Never in public navigation.
//
// prepare() allocates GPU resources, a timer and an event listener FIRST, then yields one task
// in an abortable way. Together with the fixture gates in diagnosticScenes.ts (delayed load,
// delayed or rejected preparation, failing activation) this proves that resources allocated
// before a cancellation are released, and that late results are disposed.

import { DataTexture, MeshStandardMaterial, OctahedronGeometry, RGBAFormat } from "three";
import type { SceneModule } from "../../scenes/contracts";

const nextTask = (signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Preparation cancelled", "AbortError"));
      return;
    }
    const timer = setTimeout(resolve, 0);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Preparation cancelled", "AbortError"));
      },
      { once: true },
    );
  });

export const diagnosticControlledScene: SceneModule = {
  async prepare({ resources, signal }) {
    const geometry = resources.own(new OctahedronGeometry(1.4, 0), "geometry");
    const texture = resources.own(new DataTexture(new Uint8Array([201, 255, 56, 255]), 1, 1, RGBAFormat), "texture");
    texture.needsUpdate = true;
    const material = resources.own(new MeshStandardMaterial({ color: "#C9FF38", roughness: 0.5, map: texture }), "material");
    // A scene-scoped timer and listener: released with the scope, also when cancelled.
    const interval = setInterval(() => {}, 60_000);
    resources.onDispose(() => clearInterval(interval), "timer");
    const onResize = () => {};
    window.addEventListener("resize", onResize);
    resources.onDispose(() => window.removeEventListener("resize", onResize), "listener");

    await nextTask(signal);

    return {
      camera: { fov: 45, position: [0, 0, 6.5], target: [0, 0, 0] },
      frameMode: "demand",
      View: () => (
        <>
          <ambientLight intensity={0.8} />
          <directionalLight position={[2, 3, 5]} intensity={2.2} />
          <mesh geometry={geometry} material={material} rotation={[0.4, 0.6, 0]} dispose={null} />
        </>
      ),
    };
  },
};
