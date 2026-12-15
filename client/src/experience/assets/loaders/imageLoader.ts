// Image loader (Phase 02.5): fetch with progress → ImageBitmap. LAZY MODULE.
// Used for the "image" family and for poster / ordinary texture variants.

import type { LoaderContext, LoadedAssetResult } from "../AssetManager";
import type { LoadedImage } from "../values";
import { AssetLoadError } from "../contracts";

const MIME: Record<string, string> = { png: "image/png", webp: "image/webp", jpeg: "image/jpeg", avif: "image/avif" };

/** Decode bytes into an ImageBitmap, flipped for three.js texture conventions when requested. */
export async function decodeBitmap(context: LoaderContext, buffer: ArrayBuffer, format: string, flipY: boolean): Promise<ImageBitmap> {
  context.stage("decoding");
  try {
    return await createImageBitmap(new Blob([buffer], { type: MIME[format] ?? "application/octet-stream" }), {
      imageOrientation: flipY ? "flipY" : "from-image",
      premultiplyAlpha: "none",
      colorSpaceConversion: "none",
    });
  } catch (error) {
    throw new AssetLoadError("decode", `Could not decode image ${context.url}: ${error instanceof Error ? error.message : String(error)}`, { assetId: context.definition.id, url: context.url });
  }
}

export default async function loadImage(context: LoaderContext): Promise<LoadedAssetResult<LoadedImage>> {
  const fetched = await context.fetch(context.url);
  const bitmap = await decodeBitmap(context, fetched.buffer, context.variant.format, false);
  let closed = false;
  return {
    value: { kind: "image", bitmap, width: bitmap.width, height: bitmap.height },
    bytesEstimate: bitmap.width * bitmap.height * 4,
    dispose: () => {
      if (closed) return;
      closed = true;
      bitmap.close();
    },
    facts: { width: bitmap.width, height: bitmap.height, transferBytes: fetched.buffer.byteLength },
  };
}
