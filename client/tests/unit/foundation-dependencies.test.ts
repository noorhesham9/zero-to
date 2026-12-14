import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as THREE from "three";
import { Canvas, extend, useFrame } from "@react-three/fiber";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { createStore } from "zustand/vanilla";
import { matchPath } from "react-router-dom";

// TOOLING SMOKE CHECK ONLY (Phase 02.1).
// Proves that each installed foundation package resolves, type-checks and executes basic
// non-rendering code under Node through the Vite toolchain. It is NOT a WebGL, browser,
// scene or animation test, and nothing here is imported by the application.

// Installed manifests, read as raw text through Vite (no Node type dependency needed).
const manifests = import.meta.glob("../../node_modules/{react,react-dom,three,gsap,zustand,react-router-dom,@react-three/fiber,@react-three/drei}/package.json", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const pkg = (name: string): { version: string } => {
  const raw = manifests[`../../node_modules/${name}/package.json`];
  if (raw === undefined) throw new Error(`manifest not found for ${name}`);
  return JSON.parse(raw) as { version: string };
};

describe("foundation dependency smoke checks", () => {
  it("installs the exact selected versions", () => {
    expect(pkg("react").version).toBe("18.3.1");
    expect(pkg("react-dom").version).toBe("18.3.1");
    expect(pkg("three").version).toBe("0.173.0");
    expect(pkg("@react-three/fiber").version).toBe("8.18.0");
    expect(pkg("@react-three/drei").version).toBe("9.122.0");
    expect(pkg("gsap").version).toBe("3.15.1");
    expect(pkg("zustand").version).toBe("5.1.0");
    expect(pkg("react-router-dom").version).toBe("7.18.7");
  });

  it("runs React 18 with TypeScript JSX types", () => {
    expect(renderToStaticMarkup(createElement("p", null, "zero"))).toBe("<p>zero</p>");
  });

  it("executes three.js core maths without a renderer", () => {
    expect(THREE.REVISION).toBe("173");
    const v = new THREE.Vector3(3, 4, 0);
    expect(v.length()).toBe(5);
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    expect(geometry.getAttribute("position").count).toBe(24);
    geometry.dispose();
  });

  it("resolves the React Three Fiber 8 public API", () => {
    expect(typeof Canvas).toBe("object"); // forwardRef component
    expect(typeof extend).toBe("function");
    expect(typeof useFrame).toBe("function");
  });

  // Explicit timeout (Phase 02.3): the first, cold transform of the large Drei package took
  // 5.17 s once, just over Vitest's 5 s default, while the assertion itself passes.
  it("resolves Drei 9 through a dynamic import", async () => {
    const drei = await import("@react-three/drei");
    expect(drei.OrbitControls).toBeDefined();
    expect(drei.useGLTF).toBeTypeOf("function");
  }, 30_000);

  it("tweens a plain object with GSAP and exposes ScrollTrigger and Flip", () => {
    gsap.registerPlugin(ScrollTrigger, Flip);
    const target = { x: 0 };
    const tween = gsap.to(target, { x: 100, duration: 1, ease: "none", paused: true });
    tween.progress(0.5);
    expect(target.x).toBeCloseTo(50, 5);
    tween.kill();
    expect(typeof ScrollTrigger.create).toBe("function");
    expect(typeof Flip.getState).toBe("function");
  });

  it("creates and updates a vanilla Zustand 5 store", () => {
    const store = createStore<{ count: number; inc: () => void }>()((set) => ({
      count: 0,
      inc: () => set((state) => ({ count: state.count + 1 })),
    }));
    store.getState().inc();
    expect(store.getState().count).toBe(1);
  });

  it("matches paths with React Router 7", () => {
    expect(matchPath("/work/:slug", "/work/royal-tower")?.params.slug).toBe("royal-tower");
  });
});
