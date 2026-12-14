// Diagnostic Scene B — scene replacement (Phase 02.3).
// TECHNICAL RENDERING PROTOTYPE — NOT APPROVED V3 ART DIRECTION.
//
// Differs from Scene A in shape, colour, camera and frame mode:
//   - a violet icosahedron (scope-owned geometry and material)
//   - a small textured plane (scope-owned DataTexture: exercises texture disposal)
//   - a lime sphere created declaratively in JSX, so React Three Fiber disposes it (not the scope)
//   - the ring shared with Scene A (lease)
//   - "continuous" frame mode: a slow rotation, used to verify that continuous rendering starts
//     and stops with the scene. With reduced motion the scene is static.

import { DataTexture, IcosahedronGeometry, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RGBAFormat, type Mesh } from "three";
import type { SceneModule } from "../../scenes/contracts";
import { acquireSharedRing } from "./sharedDiagnosticResources";

function checkerTexture() {
  // 2×2 RGBA checker in the approved palette (cobalt / editorial white).
  const data = new Uint8Array([49, 85, 255, 255, 245, 244, 240, 255, 245, 244, 240, 255, 49, 85, 255, 255]);
  const texture = new DataTexture(data, 2, 2, RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}

export const diagnosticReplacementScene: SceneModule = {
  async prepare({ resources, shared, reducedMotion }) {
    const geometry = resources.own(new IcosahedronGeometry(1.3, 0), "geometry");
    const material = resources.own(new MeshStandardMaterial({ color: "#A89AF5", roughness: 0.45, flatShading: true }), "material");
    const planeGeometry = resources.own(new PlaneGeometry(0.9, 0.9), "geometry");
    const texture = resources.own(checkerTexture(), "texture");
    const planeMaterial = resources.own(new MeshBasicMaterial({ map: texture }), "material");
    const ring = acquireSharedRing(resources, shared);
    const holder: { mesh: Mesh | null } = { mesh: null };

    return {
      camera: { fov: 50, position: [0, 0.6, 6.5], target: [0, 0, 0] },
      frameMode: "continuous",
      update: ({ delta }) => {
        if (reducedMotion || !holder.mesh) return;
        holder.mesh.rotation.y += delta * 0.6;
      },
      exit: () => {
        holder.mesh = null;
      },
      View: () => (
        <>
          <ambientLight intensity={0.7} />
          <directionalLight position={[-3, 4, 5]} intensity={2.2} />
          <mesh
            ref={(mesh) => {
              holder.mesh = mesh;
            }}
            geometry={geometry}
            material={material}
            rotation={[0.3, 0.2, 0]}
            dispose={null}
          />
          <mesh geometry={planeGeometry} material={planeMaterial} position={[-1.9, -1.2, 0.2]} dispose={null} />
          <mesh geometry={ring.geometry} material={ring.material} dispose={null} />
          {/* Declarative resources: created and disposed by React Three Fiber. */}
          <mesh position={[1.9, 1.2, 0]}>
            <sphereGeometry args={[0.25, 24, 16]} />
            <meshBasicMaterial color="#C9FF38" />
          </mesh>
        </>
      ),
    };
  },
};
