import { test, expect } from "../fixtures.js";
import { SCENES, gotoLab, labNavigate, readIdentity, waitForActive } from "./renderHelpers.js";

// Phase 02.3 — React StrictMode (development server only: production React does not double-invoke
// effects). StrictMode mounts → unmounts → re-mounts every effect; the renderer must survive it
// without creating a second renderer or context.

test.setTimeout(90_000);

test("StrictMode double effects create exactly one renderer and one canvas", async ({ page }) => {
  await gotoLab(page, "geometry");
  const first = await readIdentity(page);
  expect(first).toMatchObject({ canvasCount: 1, rendererCreations: 1, canvasElementsCreated: 1 });
  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  await labNavigate(page, "geometry");
  await waitForActive(page, SCENES.geometry);
  expect(await readIdentity(page)).toMatchObject({ canvasCount: 1, rendererCreations: 1, canvasElementsCreated: 1, ids: first.ids });
});
