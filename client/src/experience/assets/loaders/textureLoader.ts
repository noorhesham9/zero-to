// Texture loader (Phase 02.5). LAZY MODULE (imports three's KTX2Loader).
//
// KTX2: bytes are fetched with progress, then transcoded by three's KTX2Loader (Basis Universal
// transcoder from three 0.173.0, served from our own origin at /vendor/basis/). One KTX2Loader per
// renderer: its worker pool is a renderer-bound service, created on first use and disposed only when
// the renderer shuts down, so it is never terminated while another request still needs it.
// A worker transcode cannot be interrupted: a cancelled request's late texture is disposed by the
// Asset Manager (late-result cleanup).
// Ordinary images (png / webp / jpeg): fetch → ImageBitmap → Texture.

import { LinearFilter, LinearMipmapLinearFilter, Texture, type CompressedTexture, type WebGLRenderer } from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import type { LoaderContext, LoadedAssetResult } from "../AssetManager";
import type { LoadedTexture } from "../values";
import { AssetLoadError, type TextureAssetDefinition } from "../contracts";
import { decodeBitmap } from "./imageLoader";
import { colorSpaceForRole, estimateRgba8Bytes, formatName, isLinearColorSpace } from "./textureSupport";

export const TRANSCODER_PATH = `${import.meta.env.BASE_URL}vendor/basis/`;

class Ktx2Service {
  readonly loader: KTX2Loader;
  constructor(renderer: WebGLRenderer) {
    this.loader = new KTX2Loader().setTranscoderPath(TRANSCODER_PATH).setWorkerLimit(2).detectSupport(renderer);
  }
  dispose() {
    this.loader.dispose();
  }
}

export async function loadTextureFromContext(context: LoaderContext, role: TextureAssetDefinition["role"]): Promise<LoadedAssetResult<LoadedTexture>> {
  const fetched = await context.fetch(context.url);
  const format = context.variant.format;
  if (format === "ktx2") {
    context.stage("decoding");
    const renderer = (await context.gpu.whenAvailable(context.signal)) as WebGLRenderer;
    const service = context.gpu.service("ktx2", (bound) => new Ktx2Service(bound as WebGLRenderer));
    let texture: CompressedTexture;
    let transferBytes = 0;
    try {
      // KTX2Loader transfers the buffer to its worker (detached afterwards): measure first.
      transferBytes = fetched.buffer.byteLength;
      texture = await new Promise<CompressedTexture>((resolve, reject) => service.loader.parse(fetched.buffer, resolve, reject));
    } catch (error) {
      throw new AssetLoadError("decode", `KTX2 transcoding failed for ${context.url}: ${error instanceof Error ? error.message : String(error)}`, {
        assetId: context.definition.id,
        url: context.url,
      });
    }
    context.stage("preparing");
    context.track(texture, "texture");
    const expected = colorSpaceForRole(role);
    // The colour space of a compressed texture comes from the file (DFD transfer function); a role
    // mismatch is reported, never silently converted.
    const roleMatches = isLinearColorSpace(expected) ? isLinearColorSpace(texture.colorSpace) : texture.colorSpace === expected;
    texture.name = context.definition.id;
    texture.needsUpdate = true;
    const mipmaps = texture.mipmaps as Array<{ data: ArrayBufferView }>;
    const bytes = mipmaps.reduce((sum, level) => sum + level.data.byteLength, 0);
    void renderer;
    return {
      value: { kind: "texture", texture, compressed: (texture.format as number) !== 1023, format: formatName(texture.format as number), width: texture.image.width, height: texture.image.height, mipLevels: mipmaps.length },
      bytesEstimate: bytes,
      facts: {
        container: "KTX2",
        transcodedTo: formatName(texture.format as number),
        mipLevels: mipmaps.length,
        colorSpace: texture.colorSpace,
        roleColorSpaceMatches: roleMatches,
        transferBytes,
        gpuBytesEstimate: bytes,
      },
    };
  }
  const bitmap = await decodeBitmap(context, fetched.buffer, format, true);
  context.stage("preparing");
  const texture = context.track(new Texture(bitmap), "texture");
  texture.name = context.definition.id;
  texture.flipY = false; // already flipped by createImageBitmap
  texture.colorSpace = colorSpaceForRole(role);
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  let closed = false;
  return {
    value: { kind: "texture", texture, compressed: false, format: formatName(1023), width: bitmap.width, height: bitmap.height, mipLevels: 1 },
    bytesEstimate: estimateRgba8Bytes(bitmap.width, bitmap.height),
    dispose: () => {
      if (closed) return;
      closed = true;
      bitmap.close();
    },
    facts: { container: format.toUpperCase(), transcodedTo: "RGBA8 (uncompressed)", colorSpace: texture.colorSpace, transferBytes: fetched.buffer.byteLength },
  };
}

export default async function loadTexture(context: LoaderContext) {
  const definition = context.definition as TextureAssetDefinition;
  return loadTextureFromContext(context, definition.role);
}
