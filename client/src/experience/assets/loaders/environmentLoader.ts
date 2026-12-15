// HDR environment loader (Phase 02.5). LAZY MODULE (imports three's RGBELoader).
//
// Radiance RGBE (.hdr) bytes are fetched with progress, parsed to half-float data, kept as a CPU
// DataTexture, then prefiltered with PMREM on the SHARED renderer (no temporary renderer). The PMREM
// generator is a renderer-bound service. The prefiltered render target exists only on the GPU: it is
// stamped with the GPU generation and rebuilt from the retained CPU data after a context restoration.

import {
  DataTexture,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  PMREMGenerator,
  RGBAFormat,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import type { LoaderContext, LoadedAssetResult } from "../AssetManager";
import type { LoadedEnvironment } from "../values";
import { AssetLoadError } from "../contracts";

class PmremService {
  readonly generator: PMREMGenerator;
  constructor(renderer: WebGLRenderer) {
    this.generator = new PMREMGenerator(renderer);
  }
  dispose() {
    this.generator.dispose();
  }
}

export default async function loadEnvironment(context: LoaderContext): Promise<LoadedAssetResult<LoadedEnvironment>> {
  const fetched = await context.fetch(context.url);
  context.stage("decoding");
  let parsed: ReturnType<RGBELoader["parse"]>;
  try {
    parsed = new RGBELoader().setDataType(HalfFloatType).parse(fetched.buffer);
  } catch (error) {
    throw new AssetLoadError("decode", `Invalid HDR ${context.url}: ${error instanceof Error ? error.message : String(error)}`, { assetId: context.definition.id, url: context.url });
  }
  const source = context.track(new DataTexture(parsed.data as unknown as Uint16Array, parsed.width, parsed.height, RGBAFormat, HalfFloatType), "texture");
  source.name = `${context.definition.id}:equirect`;
  source.colorSpace = LinearSRGBColorSpace;
  source.mapping = EquirectangularReflectionMapping;
  source.flipY = true;
  source.minFilter = LinearFilter;
  source.magFilter = LinearFilter;
  source.generateMipmaps = false;
  source.needsUpdate = true;

  let target: WebGLRenderTarget | null = null;
  const value = {
    kind: "environment" as const,
    get texture() {
      if (!target) throw new AssetLoadError("gpu-unavailable", "Environment is not prepared");
      return target.texture;
    },
    width: parsed.width,
    height: parsed.height,
    generation: 0,
  };

  const result: LoadedAssetResult<LoadedEnvironment> = {
    value,
    bytesEstimate: 0,
    gpuGeneration: 0,
    facts: { format: "Radiance RGBE", width: parsed.width, height: parsed.height, dataType: "half float", transferBytes: fetched.buffer.byteLength },
  };

  const prepare = async (current: LoaderContext) => {
    current.stage("preparing");
    await current.gpu.whenAvailable(current.signal);
    const service = current.gpu.service("pmrem", (bound) => new PmremService(bound as WebGLRenderer));
    const previous = target;
    const next = service.generator.fromEquirectangular(source);
    current.track(next, "render-target");
    target = next;
    if (previous) current.untrack(previous);
    value.generation = current.gpu.generation();
    result.gpuGeneration = value.generation;
    // Cube UV layout: width × height half-float RGBA (8 bytes per texel); estimate only.
    result.bytesEstimate = next.width * next.height * 8 + parsed.width * parsed.height * 8;
    result.facts = { ...result.facts, pmrem: `${next.width}×${next.height}`, generation: value.generation };
  };

  await prepare(context);
  result.rebuild = prepare;
  return result;
}
