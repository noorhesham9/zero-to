import { describe, expect, it, vi } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { matchRoutes, type RouteObject } from "react-router-dom";
import { DuplicateSceneError, SceneRegistry, UnknownSceneError } from "../../src/experience/scenes/SceneRegistry";
import { sceneForMatches } from "../../src/experience/scenes/routeScenes";
import type { SceneDefinition } from "../../src/experience/scenes/contracts";
import { DEFAULT_CAMERA, applyCamera, resetCamera, resolveCamera, updateCameraAspect } from "../../src/experience/camera/cameraFoundation";
import { sceneRegistry } from "../../src/experience/scenes/SceneRegistry";

const definition = (id: string, load = vi.fn(async () => ({ prepare: async () => ({ View: () => null }) }))): SceneDefinition => ({
  id,
  kind: "diagnostic",
  label: id,
  load,
});

describe("Scene Registry", () => {
  it("registers scenes without loading them", () => {
    const registry = new SceneRegistry();
    const load = vi.fn(async () => ({ prepare: async () => ({ View: () => null }) }));
    registry.register(definition("diagnostic/a", load));
    expect(registry.has("diagnostic/a")).toBe(true);
    expect(registry.ids()).toEqual(["diagnostic/a"]);
    expect(load).not.toHaveBeenCalled();
  });

  it("resolves a scene module lazily through its definition", async () => {
    const registry = new SceneRegistry();
    const load = vi.fn(async () => ({ prepare: async () => ({ View: () => null }) }));
    registry.register(definition("hero", load));
    const module = await registry.require("hero").load();
    expect(load).toHaveBeenCalledTimes(1);
    expect(typeof module.prepare).toBe("function");
  });

  it("rejects a duplicate id but tolerates re-registering the same definition", () => {
    const registry = new SceneRegistry();
    const a = definition("work-gallery");
    registry.register(a);
    expect(() => registry.register(a)).not.toThrow();
    expect(() => registry.register(definition("work-gallery"))).toThrow(DuplicateSceneError);
  });

  it("handles unknown ids", () => {
    const registry = new SceneRegistry();
    expect(registry.get("nope")).toBeUndefined();
    expect(() => registry.require("nope")).toThrow(UnknownSceneError);
  });

  it("keeps scene identity stable and immutable", () => {
    const registry = new SceneRegistry();
    registry.register(definition("campaign-world/royal-tower"));
    const stored = registry.require("campaign-world/royal-tower");
    expect(Object.isFrozen(stored)).toBe(true);
    expect(registry.require("campaign-world/royal-tower")).toBe(stored);
    expect(() => registry.register(definition("Not A Valid Id"))).toThrow(TypeError);
  });

  it("notifies subscribers of registrations", () => {
    const registry = new SceneRegistry();
    const listener = vi.fn();
    const unsubscribe = registry.subscribe(listener);
    registry.register(definition("services"));
    unsubscribe();
    registry.register(definition("about"));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("the production registry is empty in Phase 02.3", () => {
    expect(sceneRegistry.ids()).toEqual([]);
  });
});

describe("route → scene selection", () => {
  const registry = new SceneRegistry();
  registry.register(definition("diagnostic/a"));
  registry.register(definition("campaign-world"));
  const routes: RouteObject[] = [
    {
      path: "/",
      children: [
        { index: true },
        { path: "work" },
        // Routes that share one scene type with different content select it from params.
        { path: "work/:slug", handle: { scene: (params: Record<string, string | undefined>) => (params.slug ? "campaign-world" : null) } },
        { path: "lab/:scene?", handle: { scene: (params: Record<string, string | undefined>) => (params.scene === "a" ? "diagnostic/a" : params.scene === "x" ? "diagnostic/unregistered" : null) } },
        { path: "fixed", handle: { scene: "diagnostic/a" } },
        { path: "*" },
      ],
    },
  ];
  // matchRoutes exposes the handle on match.route; React Router's useMatches() (used by the shell)
  // exposes it as match.handle, which is the shape sceneForMatches reads.
  const sceneFor = (path: string) =>
    sceneForMatches((matchRoutes(routes, path) ?? []).map((match) => ({ params: match.params, handle: match.route.handle })), registry);

  it("routes without a scene declaration are DOM-only", () => {
    expect(sceneFor("/")).toBeNull();
    expect(sceneFor("/work")).toBeNull();
  });

  it("selects scenes from route handles (static or from params)", () => {
    expect(sceneFor("/fixed")).toBe("diagnostic/a");
    expect(sceneFor("/lab/a")).toBe("diagnostic/a");
    expect(sceneFor("/work/monstel")).toBe("campaign-world");
    expect(sceneFor("/work/royal-tower")).toBe("campaign-world");
  });

  it("unknown routes and unregistered scene ids resolve to DOM-only", () => {
    expect(sceneFor("/does/not/exist")).toBeNull();
    expect(sceneFor("/lab/x")).toBeNull();
    expect(sceneFor("/lab")).toBeNull();
  });
});

describe("camera foundation", () => {
  it("has a documented default camera", () => {
    expect(DEFAULT_CAMERA).toMatchObject({ fov: 45, near: 0.1, far: 100, position: [0, 0, 6], target: [0, 0, 0] });
  });

  it("merges scene requirements and rejects invalid values", () => {
    expect(resolveCamera({ fov: 60, position: [1, 2, 3] })).toMatchObject({ fov: 60, near: 0.1, position: [1, 2, 3] });
    expect(resolveCamera({ fov: 0, near: -1, position: [Number.NaN, 0, 0] as unknown as [number, number, number] })).toMatchObject({
      fov: 45,
      near: 0.1,
      position: [0, 0, 6],
    });
    expect(resolveCamera({ near: 50, far: 10 })).toMatchObject({ near: 0.1, far: 100 });
  });

  it("applies a scene camera and transfers ownership back to the default on reset", () => {
    const camera = new PerspectiveCamera();
    applyCamera(camera, resolveCamera({ fov: 50, position: [0, 0.6, 6.5], target: [0, 0, 0] }));
    expect(camera.fov).toBe(50);
    expect(camera.position.toArray()).toEqual([0, 0.6, 6.5]);
    const direction = camera.getWorldDirection(new Vector3());
    expect(direction.z).toBeLessThan(0); // looks toward the origin, down −Z
    resetCamera(camera);
    expect(camera.fov).toBe(45);
    expect(camera.position.toArray()).toEqual([0, 0, 6]);
    const reset = camera.getWorldDirection(new Vector3());
    expect(reset.x).toBeCloseTo(0);
    expect(reset.y).toBeCloseTo(0);
    expect(reset.z).toBeCloseTo(-1);
  });

  it("updates the aspect ratio and projection for a viewport, ignoring empty sizes", () => {
    const camera = new PerspectiveCamera();
    const before = camera.projectionMatrix.clone();
    expect(updateCameraAspect(camera, 390, 844)).toBe(true);
    expect(camera.aspect).toBeCloseTo(390 / 844);
    expect(camera.projectionMatrix.equals(before)).toBe(false);
    expect(updateCameraAspect(camera, 390, 844)).toBe(false);
    expect(updateCameraAspect(camera, 0, 844)).toBe(false);
    expect(camera.aspect).toBeCloseTo(390 / 844);
  });
});
