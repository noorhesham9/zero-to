// WebGL capability gate (Phase 02.3).
//
// three.js r173 requires WebGL 2 ("WebGL 1 is not supported since r163"). Before downloading
// the renderer runtime, the shell only checks that the WebGL 2 API exists. This check creates
// NO context: the actual capability test is the real renderer initialization, which either
// yields the one primary context or fails and leaves the site DOM-only. No throw-away probing
// context is created, so there is never a second context to release.

export function hasWebGL2Api(target: typeof globalThis = globalThis): boolean {
  return typeof (target as { WebGL2RenderingContext?: unknown }).WebGL2RenderingContext === "function";
}
