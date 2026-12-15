// Diagnostic scene registration and test fixtures (Phase 02.3).
// TECHNICAL RENDERING PROTOTYPES — NOT APPROVED V3 ART DIRECTION.
//
// Imported only by the render lab route, which exists only in development and in the
// diagnostics build (`vite build --mode diagnostics`). The normal production build contains
// neither this module nor the three diagnostic scene modules.
//
// Fixture gates let browser tests control timing deterministically (no sleeps):
//   gate("load", id)     the scene module import resolves only after release("load", id)
//   gate("prepare", id)  prepare() allocates its resources, then waits for release("prepare", id)
//   failPrepare(id)      prepare() allocates its resources, then rejects
//   failEnter(id)        activation (enter) throws
// Each gate records whether it was reached, so tests can wait for the right moment.

import type { PreparedScene, SceneDefinition, SceneId, SceneModule } from "../scenes/contracts";
import { sceneRegistry } from "../scenes/SceneRegistry";
import { FIXTURES_GLOBAL } from "./renderDiagnostics";

export const DIAGNOSTIC_SCENES = {
  geometry: "diagnostic/geometry",
  replacement: "diagnostic/replacement",
  controlled: "diagnostic/controlled",
  motion: "diagnostic/motion",
  composition: "diagnostic/composition",
  assets: "diagnostic/assets",
  assetComposition: "diagnostic/asset-composition",
} as const;

type GateKind = "load" | "prepare";

interface Gate {
  promise: Promise<void>;
  release: () => void;
  reached: boolean;
}

const gates = new Map<string, Gate>();
const failingPrepare = new Set<SceneId>();
const failingEnter = new Set<SceneId>();
const loadCounts = new Map<SceneId, number>();

const gateKey = (kind: GateKind, id: SceneId) => `${kind}:${id}`;

function gate(kind: GateKind, id: SceneId) {
  let release = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  gates.set(gateKey(kind, id), { promise, release, reached: false });
}

async function pass(kind: GateKind, id: SceneId) {
  const entry = gates.get(gateKey(kind, id));
  if (!entry) return;
  entry.reached = true;
  await entry.promise;
}

export const fixtures = {
  gate,
  release(kind: GateKind, id: SceneId) {
    const entry = gates.get(gateKey(kind, id));
    gates.delete(gateKey(kind, id));
    entry?.release();
  },
  reached: (kind: GateKind, id: SceneId) => gates.get(gateKey(kind, id))?.reached ?? false,
  failPrepare: (id: SceneId) => void failingPrepare.add(id),
  failEnter: (id: SceneId) => void failingEnter.add(id),
  loadCount: (id: SceneId) => loadCounts.get(id) ?? 0,
  reset() {
    for (const entry of gates.values()) entry.release();
    gates.clear();
    failingPrepare.clear();
    failingEnter.clear();
  },
};

function withFixtures(id: SceneId, load: () => Promise<SceneModule>): () => Promise<SceneModule> {
  return async () => {
    loadCounts.set(id, (loadCounts.get(id) ?? 0) + 1);
    await pass("load", id);
    const module = await load();
    return {
      async prepare(context): Promise<PreparedScene> {
        const prepared = await module.prepare(context);
        await pass("prepare", id);
        if (failingPrepare.has(id)) throw new Error(`fixture: preparation of ${id} rejected`);
        if (failingEnter.has(id)) {
          return {
            ...prepared,
            enter: () => {
              throw new Error(`fixture: activation of ${id} failed`);
            },
          };
        }
        return prepared;
      },
    };
  };
}

const definitions: SceneDefinition[] = [
  {
    id: DIAGNOSTIC_SCENES.geometry,
    kind: "diagnostic",
    label: "Diagnostic A — geometry and layers",
    load: withFixtures(DIAGNOSTIC_SCENES.geometry, async () => (await import("./scenes/DiagnosticGeometryScene")).diagnosticGeometryScene),
  },
  {
    id: DIAGNOSTIC_SCENES.replacement,
    kind: "diagnostic",
    label: "Diagnostic B — replacement",
    load: withFixtures(DIAGNOSTIC_SCENES.replacement, async () => (await import("./scenes/DiagnosticReplacementScene")).diagnosticReplacementScene),
  },
  {
    id: DIAGNOSTIC_SCENES.controlled,
    kind: "diagnostic",
    label: "Diagnostic C — cancellation and failure",
    load: withFixtures(DIAGNOSTIC_SCENES.controlled, async () => (await import("./scenes/DiagnosticControlledScene")).diagnosticControlledScene),
  },
  {
    id: DIAGNOSTIC_SCENES.motion,
    kind: "diagnostic",
    label: "Diagnostic M — unified motion consumers",
    load: withFixtures(DIAGNOSTIC_SCENES.motion, async () => (await import("./scenes/DiagnosticMotionScene")).diagnosticMotionScene),
  },
  {
    id: DIAGNOSTIC_SCENES.composition,
    kind: "diagnostic",
    label: "Diagnostic H — hybrid composition object",
    load: withFixtures(DIAGNOSTIC_SCENES.composition, async () => (await import("./scenes/DiagnosticCompositionScene")).diagnosticCompositionScene),
  },
  {
    id: DIAGNOSTIC_SCENES.assets,
    kind: "diagnostic",
    label: "Diagnostic I — managed assets (Phase 02.5)",
    load: withFixtures(DIAGNOSTIC_SCENES.assets, async () => (await import("./scenes/DiagnosticAssetScene")).diagnosticAssetScene),
  },
  {
    id: DIAGNOSTIC_SCENES.assetComposition,
    kind: "diagnostic",
    label: "Diagnostic J — hybrid composition with a managed model (Phase 02.5)",
    load: withFixtures(DIAGNOSTIC_SCENES.assetComposition, async () => (await import("./scenes/DiagnosticAssetCompositionScene")).diagnosticAssetCompositionScene),
  },
];

let registered = false;

/** Idempotent. */
export function registerDiagnosticScenes() {
  if (registered) return;
  registered = true;
  for (const definition of definitions) sceneRegistry.register(definition);
  (window as unknown as Record<string, unknown>)[FIXTURES_GLOBAL] = fixtures;
}
