# Phase 02.3 — Scene Contract and Registry

Source: `client/src/experience/scenes/contracts.ts`, `SceneRegistry.ts`, `routeScenes.ts`.

## 1. Division of responsibilities (adapted to React Three Fiber)

The conceptual `prepare / enter / update / exit / cancel / dispose` interface is kept, but split so that it fits R3F's declarative model:

| Part | Role | Who calls it |
|---|---|---|
| `SceneDefinition` | registry entry: `id`, `kind`, diagnostic `label`, `load()` | Scene Director |
| `SceneModule.prepare(context)` | all asynchronous work; allocates through `context.resources` | Scene Director |
| `PreparedScene.View` | declarative R3F content, rendered only while active | the shared R3F stage |
| `PreparedScene.enter(context)` | synchronous activation hook; throwing fails the activation | Scene Director |
| `PreparedScene.update(frame)` | per rendered frame while active; must not set React state | the stage's single `useFrame` |
| `PreparedScene.exit(reason)` | synchronous, once, when the scene stops being active | Scene Director |
| cancel | **director-owned**: aborts `context.signal`, closes the request's `ResourceScope` | Scene Director |
| dispose | **director-owned**: `PreparedScene.dispose?.()` + `ResourceScope.dispose()`, exactly once | Scene Director |

Cancel and dispose are not scene methods because a scene cannot be trusted to free what it allocated before it was cancelled; the director owns the scope, so cancellation and late results are cleaned up even if the scene ignores the signal.

## 2. Typed interfaces (final)

```ts
type SceneId = string;   // stable, lower-case, e.g. "diagnostic/geometry", "campaign-world/royal-tower"
type SceneKind = "diagnostic" | "hero" | "work-gallery" | "campaign-world" | "services" | "about" | "contact";

interface SceneDefinition { id: SceneId; kind: SceneKind; label: string; load(): Promise<SceneModule> }
interface SceneModule { prepare(context: ScenePreparationContext): Promise<PreparedScene> }

interface ScenePreparationContext {
  id: SceneId;
  signal: AbortSignal;              // aborted on supersede, context loss, shutdown
  resources: ResourceScope;         // owned resources of this request
  shared: SharedResourceRegistry;   // reference-counted shared resources
  reducedMotion: boolean;
}

interface PreparedScene {
  View: ComponentType<{ reducedMotion: boolean }>;
  camera?: { fov?; near?; far?; position?: [x, y, z]; target?: [x, y, z] };
  frameMode?: "demand" | "continuous";
  enter?(context: { id; invalidate(); reducedMotion }): void;
  update?(frame: { delta; elapsed; invalidate() }): void;
  exit?(reason: "replaced" | "cleared" | "failed" | "context-lost" | "shutdown"): void;
  dispose?(): void;                 // optional extra, idempotent cleanup
}

interface RouteSceneHandle { scene?: SceneId | ((params) => SceneId | null) }
```

Error reporting: a rejected `load()`/`prepare()` or a throwing `enter()` puts the director in `failed` with `failedId` and an `error` string (`Name: message`); nothing is thrown to React.

Future integration points (types only, no implementation): `camera` requirements for the future Camera/Motion Engine; `frameMode` for continuous scenes; `SceneKind` for future categories; the transition engine will sit between `prepare` and the commit (see SCENE-DIRECTOR-AND-LIFECYCLE.md §8).

## 3. Registry API

| Method | Behaviour (unit-tested) |
|---|---|
| `register(definition)` | validates the id (`^[a-z][a-z0-9]*([-/][a-z0-9]+)*$`), freezes and stores the same object; re-registering **the same object** is a no-op; a different definition with the same id throws `DuplicateSceneError` |
| `has(id)`, `get(id)` | lookup; `get` returns `undefined` for unknown ids |
| `require(id)` | lookup that throws `UnknownSceneError` |
| `ids()` | registered ids |
| `subscribe(listener)` | bound; notifies on registration (the shell re-evaluates the route's scene) |

Registration never loads anything: `load()` runs only when the director starts a request ("registers scenes without loading them"). The production registry is **empty** in Phase 02.3 (unit test "the production registry is empty").

## 4. Scene ids registered in Phase 02.3

| Id | Kind | Build | Purpose |
|---|---|---|---|
| `diagnostic/geometry` | diagnostic | development + diagnostics only | A: geometry and layer verification |
| `diagnostic/replacement` | diagnostic | development + diagnostics only | B: replacement, continuous mode, texture, R3F-declarative child |
| `diagnostic/controlled` | diagnostic | development + diagnostics only | C: cancellation and failure fixture |

Ids for future categories (hero, work gallery, campaign worlds, services, about, contact) are **not** registered and have no implementation.

## 5. Route integration

Scenes are declared on routes through React Router's `handle`, so the centralized route registry stays the single route definition. `sceneForMatches(matches, registry)`: the deepest matching route with a `scene` declaration wins; a function receives the route params (routes that share one scene type with different content, e.g. a future `campaign-world` for `/work/:slug`); an undeclared route, an unknown route (`*`) or an id that is not registered yields `null` (DOM-only).

Phase 02.3 adds **no** `handle` to the public routes `/`, `/work`, `/work/:slug` or `*`: they remain DOM-only. Only the diagnostics-build lab route `/__render-lab/:scene?` declares scenes (`geometry`, `replacement`, `controlled`, `none` → null, `unregistered` → an unregistered id → null).

Homepage sections selecting scenes (scroll-driven) is **not** implemented; the director accepts requests from any future source.

## 6. Future responsibilities

- Register real scenes only after art direction (Phase 03+) and the owner's approval; give each its own chunk.
- Route-level code splitting of project pages when cinematic project content makes it necessary (owner condition from 02.2).
- Prefetch/preparation of adjacent scenes belongs to the future Asset Manager (02.5), not to the registry.
