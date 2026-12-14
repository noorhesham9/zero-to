// Diagnostic Scene A — geometry and layer verification (Phase 02.3).
// TECHNICAL RENDERING PROTOTYPE — NOT APPROVED V3 ART DIRECTION. Registered only in development
// and in the diagnostics build; never part of public navigation.
//
// A static (demand-rendered) orange cube in the centre of the view, framed by a thin ring that
// is shared with Diagnostic Scene B (to test shared-resource protection).

import { BoxGeometry, MeshStandardMaterial } from "three";
import type { SceneModule } from "../../scenes/contracts";
import { acquireSharedRing } from "./sharedDiagnosticResources";

export const diagnosticGeometryScene: SceneModule = {
  async prepare({ resources, shared }) {
    const geometry = resources.own(new BoxGeometry(1.8, 1.8, 1.8), "geometry");
    const material = resources.own(new MeshStandardMaterial({ color: "#FF7548", roughness: 0.6, metalness: 0.05 }), "material");
    const ring = acquireSharedRing(resources, shared);
    return {
      camera: { fov: 45, position: [0, 0, 7], target: [0, 0, 0] },
      frameMode: "demand",
      View: () => (
        <>
          <ambientLight intensity={0.8} />
          <directionalLight position={[3, 4, 5]} intensity={2.4} />
          {/* dispose={null}: these objects are owned by the scene's ResourceScope, not by R3F. */}
          <mesh geometry={geometry} material={material} rotation={[0.5, 0.7, 0]} dispose={null} />
          <mesh geometry={ring.geometry} material={ring.material} dispose={null} />
        </>
      ),
    };
  },
};
