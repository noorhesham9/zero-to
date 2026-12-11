// Future scene layer mount boundary (Phase 02.2).
//
// An empty, fixed, full-viewport element behind the semantic DOM. It takes no layout space,
// never receives pointer events and is hidden from assistive technology.
//
// Deliberately contains NO <canvas>, imports no three / @react-three/fiber / @react-three/drei,
// creates no WebGL context, runs no render loop and performs no capability detection.
// The persistent shared Canvas is mounted here in Phase 02.3, only after separate authorization.
export const SCENE_HOST_ID = "scene-host";

export function SceneHost() {
  return <div id={SCENE_HOST_ID} className="layer layer--scene" data-layer="scene" aria-hidden="true" />;
}
