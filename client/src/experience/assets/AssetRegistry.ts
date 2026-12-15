// Typed Asset Registry (Phase 02.5). Pure TypeScript, no three.js.
//
// Holds asset definitions, validates them on registration and resolves ids, variants, dependency
// order and fallback chains. A registry created with `allowDiagnostic: false` rejects diagnostic
// assets, so the production registry can never serve laboratory fixtures.

import type { AssetDefinition, AssetFamily, AssetId, AssetVariant } from "./contracts";
import { AssetLoadError } from "./contracts";
import { QUALITY_TIERS, isQualityTier, tierIndex, type QualityTier } from "../quality/profiles";

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*)*$/;
/** Local absolute paths (C:\..., \\server\..., file:) must never reach a client. */
const LOCAL_PATH = /^(?:[a-zA-Z]:[\\/]|\\\\|file:)/;

const FORMATS: Record<AssetFamily, readonly string[]> = {
  model: ["glb", "gltf", "poster"],
  texture: ["ktx2", "png", "webp", "jpeg"],
  environment: ["hdr"],
  image: ["png", "webp", "jpeg", "avif"],
};

export class AssetValidationError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(`Invalid asset definition: ${problems.join("; ")}`);
    this.name = "AssetValidationError";
  }
}

export interface AssetRegistryOptions {
  /** False for the production registry: diagnostic assets are rejected. */
  allowDiagnostic: boolean;
}

/** Problems with one definition, independent of the rest of the registry. */
export function validateDefinition(definition: AssetDefinition, options: AssetRegistryOptions): string[] {
  const problems: string[] = [];
  const at = `asset "${definition.id}"`;
  if (!ID_PATTERN.test(definition.id)) problems.push(`${at}: id must be lowercase segments separated by "/"`);
  if (!definition.version) problems.push(`${at}: version is required`);
  if (!FORMATS[definition.family]) problems.push(`${at}: unknown family "${definition.family as string}"`);
  if (![0, 1, 2, 3, 4].includes(definition.priority)) problems.push(`${at}: priority must be 0–4`);
  if (definition.origin === "diagnostic" && !options.allowDiagnostic) problems.push(`${at}: diagnostic assets are not allowed in this registry`);
  if (definition.origin === "production" && definition.provenance.reviewStatus === "diagnostic") problems.push(`${at}: a production asset cannot have review status "diagnostic"`);
  for (const field of ["source", "licence", "owner"] as const) {
    if (!definition.provenance[field]) problems.push(`${at}: provenance.${field} is required`);
  }
  if (definition.variants.length === 0) problems.push(`${at}: at least one variant is required`);
  const variantIds = new Set<string>();
  const covered = new Set<QualityTier>();
  for (const variant of definition.variants) {
    const where = `${at} variant "${variant.id}"`;
    if (variantIds.has(variant.id)) problems.push(`${where}: duplicate variant id`);
    variantIds.add(variant.id);
    if (!variant.url || LOCAL_PATH.test(variant.url)) problems.push(`${where}: url must be a site-relative or http(s) URL, never a local file path`);
    if (!FORMATS[definition.family]?.includes(variant.format)) problems.push(`${where}: format "${variant.format}" is not valid for family ${definition.family}`);
    if (variant.tiers.length === 0 || !variant.tiers.every(isQualityTier)) problems.push(`${where}: tiers must be a non-empty list of quality tiers`);
    for (const tier of variant.tiers) covered.add(tier);
    if (variant.bytes !== undefined && (!Number.isInteger(variant.bytes) || variant.bytes < 0)) problems.push(`${where}: bytes must be a measured non-negative integer`);
  }
  if (definition.family === "model" && definition.instancing !== "clone") problems.push(`${at}: only "clone" instancing is supported`);
  if (definition.dependencies?.includes(definition.id)) problems.push(`${at}: depends on itself`);
  if (definition.fallback === definition.id) problems.push(`${at}: falls back to itself`);
  return problems;
}

export class AssetRegistry {
  private readonly definitions = new Map<AssetId, AssetDefinition>();

  constructor(readonly options: AssetRegistryOptions) {}

  /** Register definitions atomically: either all are added or none (on any validation problem). */
  register(...definitions: AssetDefinition[]): void {
    const problems: string[] = [];
    const incoming = new Map<AssetId, AssetDefinition>();
    for (const definition of definitions) {
      if (this.definitions.has(definition.id) || incoming.has(definition.id)) {
        problems.push(`asset "${definition.id}": duplicate id`);
        continue;
      }
      problems.push(...validateDefinition(definition, this.options));
      incoming.set(definition.id, definition);
    }
    const lookup = (id: AssetId) => incoming.get(id) ?? this.definitions.get(id);
    for (const definition of incoming.values()) {
      for (const dependency of definition.dependencies ?? []) {
        if (!lookup(dependency)) problems.push(`asset "${definition.id}": missing dependency "${dependency}"`);
      }
      if (definition.fallback) {
        const fallback = lookup(definition.fallback);
        if (!fallback) problems.push(`asset "${definition.id}": missing fallback "${definition.fallback}"`);
        else if (fallback.family !== definition.family) problems.push(`asset "${definition.id}": fallback "${fallback.id}" is a ${fallback.family}, not a ${definition.family}`);
      }
    }
    if (problems.length === 0) {
      const cycle = findCycle([...incoming.values()], lookup);
      if (cycle) problems.push(`circular dependency: ${cycle.join(" → ")}`);
      for (const definition of incoming.values()) {
        const loop = fallbackLoop(definition.id, lookup);
        if (loop) problems.push(`circular fallback chain: ${loop.join(" → ")}`);
      }
    }
    if (problems.length > 0) throw new AssetValidationError(problems);
    for (const definition of incoming.values()) this.definitions.set(definition.id, definition);
  }

  /** Register definitions that may already be present (idempotent for the same object). */
  ensure(...definitions: AssetDefinition[]): void {
    const missing = definitions.filter((definition) => this.definitions.get(definition.id) !== definition);
    if (missing.length > 0) this.register(...missing);
  }

  has(id: AssetId) {
    return this.definitions.has(id);
  }

  resolve(id: AssetId): AssetDefinition {
    const definition = this.definitions.get(id);
    if (!definition) throw new AssetLoadError("unknown-asset", `Unknown asset "${id}"`, { assetId: id });
    return definition;
  }

  /**
   * Variant for a tier: an exact match, otherwise the variant whose tiers are nearest; on equal
   * distance the CHEAPER variant wins. Deterministic for every tier.
   */
  resolveVariant(id: AssetId, tier: QualityTier): AssetVariant {
    const definition = this.resolve(id);
    const exact = definition.variants.find((variant) => variant.tiers.includes(tier));
    if (exact) return exact;
    const wanted = tierIndex(tier);
    const ranked = [...definition.variants].sort((a, b) => score(a, wanted) - score(b, wanted));
    return ranked[0];
  }

  /** Dependencies first (depth-first, each once), ending with the asset itself. */
  dependencyOrder(id: AssetId): AssetId[] {
    const order: AssetId[] = [];
    const visit = (current: AssetId) => {
      if (order.includes(current)) return;
      for (const dependency of this.resolve(current).dependencies ?? []) visit(dependency);
      order.push(current);
    };
    visit(id);
    return order;
  }

  /** The asset followed by its fallbacks, in order. Registration guarantees there is no loop. */
  fallbackChain(id: AssetId): AssetId[] {
    const chain: AssetId[] = [];
    let current: AssetId | undefined = id;
    while (current && !chain.includes(current)) {
      chain.push(current);
      current = this.resolve(current).fallback;
    }
    return chain;
  }

  isDiagnostic(id: AssetId) {
    return this.resolve(id).origin === "diagnostic";
  }

  list(): AssetDefinition[] {
    return [...this.definitions.values()];
  }
}

/** Tier distance, preferring cheaper variants on ties (cheaper = higher tier index). */
function score(variant: AssetVariant, wanted: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (const tier of variant.tiers) {
    const index = tierIndex(tier);
    const distance = index >= wanted ? (index - wanted) * 2 : (wanted - index) * 2 + 1;
    best = Math.min(best, distance);
  }
  return best;
}

function findCycle(definitions: AssetDefinition[], lookup: (id: AssetId) => AssetDefinition | undefined): AssetId[] | null {
  const state = new Map<AssetId, "visiting" | "done">();
  const stack: AssetId[] = [];
  const visit = (id: AssetId): AssetId[] | null => {
    if (state.get(id) === "done") return null;
    if (state.get(id) === "visiting") return [...stack.slice(stack.indexOf(id)), id];
    state.set(id, "visiting");
    stack.push(id);
    for (const dependency of lookup(id)?.dependencies ?? []) {
      const cycle = visit(dependency);
      if (cycle) return cycle;
    }
    stack.pop();
    state.set(id, "done");
    return null;
  };
  for (const definition of definitions) {
    const cycle = visit(definition.id);
    if (cycle) return cycle;
  }
  return null;
}

function fallbackLoop(id: AssetId, lookup: (id: AssetId) => AssetDefinition | undefined): AssetId[] | null {
  const seen: AssetId[] = [];
  let current: AssetId | undefined = id;
  while (current) {
    if (seen.includes(current)) return [...seen, current];
    seen.push(current);
    current = lookup(current)?.fallback;
  }
  return null;
}

export const ALL_TIERS = QUALITY_TIERS;
