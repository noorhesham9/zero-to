// Shared texture helpers for the lazy loaders (Phase 02.5).

import {
  LinearSRGBColorSpace,
  NoColorSpace,
  RGBAFormat,
  RGBA_ASTC_4x4_Format,
  RGBA_BPTC_Format,
  RGBA_ETC2_EAC_Format,
  RGBA_PVRTC_4BPPV1_Format,
  RGBA_S3TC_DXT1_Format,
  RGBA_S3TC_DXT5_Format,
  RGB_ETC1_Format,
  RGB_ETC2_Format,
  RGB_PVRTC_4BPPV1_Format,
  RGB_S3TC_DXT1_Format,
  SRGBColorSpace,
  type ColorSpace,
} from "three";
import { COLOR_TEXTURE_ROLES, type TextureRole } from "../contracts";

/** Colour roles are sRGB; data roles (normal, roughness, ...) are linear and must not be converted. */
export function colorSpaceForRole(role: TextureRole): ColorSpace {
  return COLOR_TEXTURE_ROLES.includes(role) ? SRGBColorSpace : NoColorSpace;
}

export const isLinearColorSpace = (space: string) => space === NoColorSpace || space === LinearSRGBColorSpace;

const FORMAT_NAMES: Record<number, string> = {
  [RGBAFormat]: "RGBA8 (uncompressed)",
  [RGBA_ASTC_4x4_Format]: "ASTC 4x4",
  [RGBA_BPTC_Format]: "BC7 (BPTC)",
  [RGBA_ETC2_EAC_Format]: "ETC2 RGBA",
  [RGB_ETC2_Format]: "ETC2 RGB",
  [RGB_ETC1_Format]: "ETC1",
  [RGBA_S3TC_DXT1_Format]: "BC1 RGBA (DXT1)",
  [RGB_S3TC_DXT1_Format]: "BC1 (DXT1)",
  [RGBA_S3TC_DXT5_Format]: "BC3 (DXT5)",
  [RGBA_PVRTC_4BPPV1_Format]: "PVRTC RGBA",
  [RGB_PVRTC_4BPPV1_Format]: "PVRTC RGB",
};

export const formatName = (format: number) => FORMAT_NAMES[format] ?? `three format ${format}`;

/** Estimated bytes of an uncompressed RGBA8 texture with a full mip chain. */
export const estimateRgba8Bytes = (width: number, height: number, mipmaps = true) => Math.round(width * height * 4 * (mipmaps ? 4 / 3 : 1));
