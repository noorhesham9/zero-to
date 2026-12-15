// Diagnostic asset fixtures (Phase 02.5). TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED
// FINAL V3 ART DIRECTION.
//
// Generates every diagnostic fixture used by the asset and quality laboratories, from code, with no
// third-party content and no external tool:
//   models/marker-{ultra,high,balanced}.glb    binary glTF icospheres (quality variants of one asset)
//   models/marker-poster.png                    Lite variant: a flat poster of the same marker
//   models/marker-external.gltf (+ .bin, -albedo.png)  glTF with EXTERNAL buffer and image
//   models/missing-dependency.gltf              glTF whose buffer file does not exist
//   models/invalid.glb                          glTF magic followed by a broken chunk
//   textures/pattern.ktx2                       KTX2, Basis Universal UASTC 4x4, 7 mip levels
//   textures/pattern.png                        ordinary fallback of the same pattern
//   textures/corrupted.ktx2                     the KTX2 truncated inside its level data
//   environments/studio.hdr                     Radiance RGBE equirectangular HDR (values up to 24)
//   environments/invalid.hdr                    not an HDR file
//   manifest.json                               sizes, SHA-256, geometry statistics, provenance
//
// The KTX2 holds UASTC solid-colour blocks (mode 8) with ETC1 hints; it was verified with the
// official Basis Universal transcoder shipped in three 0.173.0 (decodes to the exact colours).
// Output: diagnostics-assets/ (served only by the dev server and copied only into the diagnostics
// build; see vite.config.js). Run: node scripts/generate-diagnostic-assets.mjs

import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync, readdirSync, statSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "diagnostics-assets");
const GENERATOR = "zero-to scripts/generate-diagnostic-assets.mjs (Phase 02.5)";

const write = (path, data) => {
  const file = join(out, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
};

// ---------- colour helpers ----------------------------------------------------------------------
const hex = (value) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
const PALETTE = {
  black: hex("#08090D"),
  white: hex("#F5F4F0"),
  cobalt: hex("#3155FF"),
  violet: hex("#A89AF5"),
  orange: hex("#FF7548"),
  lime: hex("#C9FF38"),
};
const srgbToLinear = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

// ---------- PNG (RGBA8, no interlace) -----------------------------------------------------------
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (bytes) => {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a = 255] = pixel(x, y);
      raw.set([r, g, b, a], y * (width * 4 + 1) + 1 + x * 4);
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- geometry -----------------------------------------------------------------------------
function icosphere(detail) {
  const t = (1 + Math.sqrt(5)) / 2;
  let positions = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t],
    [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ].map((p) => normalize(p));
  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  for (let level = 0; level < detail; level += 1) {
    const cache = new Map();
    const middle = (a, b) => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      if (!cache.has(key)) {
        cache.set(key, positions.length);
        positions.push(normalize(positions[a].map((v, i) => (v + positions[b][i]) / 2)));
      }
      return cache.get(key);
    };
    faces = faces.flatMap(([a, b, c]) => {
      const ab = middle(a, b), bc = middle(b, c), ca = middle(c, a);
      return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]];
    });
  }
  const uvs = positions.map(([x, y, z]) => [0.5 + Math.atan2(z, x) / (2 * Math.PI), 0.5 - Math.asin(y) / Math.PI]);
  return { positions, normals: positions, uvs, indices: faces.flat() };
}
function normalize(p) {
  const length = Math.hypot(...p);
  return p.map((v) => v / length);
}
function cube() {
  // 24 vertices (flat normals, one UV square per face).
  const faces = [
    { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
    { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
    { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
  ];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const { n, u, v } of faces) {
    const base = positions.length;
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      positions.push(n.map((c, i) => (c + su * u[i] + sv * v[i]) * 0.5));
      normals.push(n);
      uvs.push([(su + 1) / 2, 1 - (sv + 1) / 2]);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { positions, normals, uvs, indices };
}

// ---------- glTF ---------------------------------------------------------------------------------
function meshBuffers(mesh) {
  const f32 = (rows) => Buffer.from(new Float32Array(rows.flat()).buffer);
  const indexType = mesh.positions.length > 65535 ? Uint32Array : Uint16Array;
  const parts = [f32(mesh.positions), f32(mesh.normals), f32(mesh.uvs), Buffer.from(new indexType(mesh.indices).buffer)];
  const views = [];
  let offset = 0;
  const padded = [];
  parts.forEach((part, i) => {
    views.push({ buffer: 0, byteOffset: offset, byteLength: part.length, target: i === 3 ? 34963 : 34962 });
    const pad = (4 - (part.length % 4)) % 4;
    padded.push(part, Buffer.alloc(pad));
    offset += part.length + pad;
  });
  const min = [0, 1, 2].map((i) => Math.min(...mesh.positions.map((p) => p[i])));
  const max = [0, 1, 2].map((i) => Math.max(...mesh.positions.map((p) => p[i])));
  const accessors = [
    { bufferView: 0, componentType: 5126, count: mesh.positions.length, type: "VEC3", min, max },
    { bufferView: 1, componentType: 5126, count: mesh.normals.length, type: "VEC3" },
    { bufferView: 2, componentType: 5126, count: mesh.uvs.length, type: "VEC2" },
    { bufferView: 3, componentType: indexType === Uint32Array ? 5125 : 5123, count: mesh.indices.length, type: "SCALAR" },
  ];
  return { bin: Buffer.concat(padded), views, accessors };
}

function gltfDocument(mesh, { name, material, buffer, extras }) {
  const { bin, views, accessors } = meshBuffers(mesh);
  return {
    bin,
    json: {
      asset: { version: "2.0", generator: GENERATOR, extras: { label: "TECHNICAL ASSET PROTOTYPE — NOT APPROVED FINAL V3 ART DIRECTION" } },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ mesh: 0, name }],
      meshes: [{ name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }], extras }],
      materials: [material],
      accessors,
      bufferViews: views,
      buffers: [{ byteLength: bin.length, ...(buffer ?? {}) }],
    },
  };
}

function glb(json, bin) {
  let jsonBytes = Buffer.from(JSON.stringify(json), "utf8");
  jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc((4 - (jsonBytes.length % 4)) % 4, 0x20)]);
  const binBytes = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
  const header = Buffer.alloc(12);
  header.write("glTF", 0, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonBytes.length + 8 + binBytes.length, 8);
  const chunkHeader = (length, type) => {
    const h = Buffer.alloc(8);
    h.writeUInt32LE(length, 0);
    h.write(type, 4, "ascii");
    return h;
  };
  return Buffer.concat([header, chunkHeader(jsonBytes.length, "JSON"), jsonBytes, chunkHeader(binBytes.length, "BIN\0"), binBytes]);
}

const cobaltLinear = PALETTE.cobalt.map(srgbToLinear);
const markerMaterial = { name: "marker", pbrMetallicRoughness: { baseColorFactor: [...cobaltLinear, 1], metallicFactor: 0.1, roughnessFactor: 0.35 } };

const stats = {};
for (const [variant, detail] of [["ultra", 4], ["high", 3], ["balanced", 2]]) {
  const mesh = icosphere(detail);
  const { json, bin } = gltfDocument(mesh, { name: `marker-${variant}`, material: markerMaterial, extras: { variant } });
  write(`models/marker-${variant}.glb`, glb(json, bin));
  stats[`models/marker-${variant}.glb`] = { triangles: mesh.indices.length / 3, vertices: mesh.positions.length };
}

// Lite variant: a flat poster of the marker (a cobalt disc with a soft rim on transparent).
write("models/marker-poster.png", png(128, 128, (x, y) => {
  const d = Math.hypot(x - 63.5, y - 63.5) / 60;
  if (d > 1) return [0, 0, 0, 0];
  const shade = 0.55 + 0.45 * Math.max(0, 1 - Math.hypot(x - 45, y - 45) / 70);
  return [...PALETTE.cobalt.map((c) => Math.round(c * shade)), 255];
}));

// glTF with external dependencies: cube + external .bin + external albedo PNG.
{
  const mesh = cube();
  const material = { name: "external-albedo", pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.6 } };
  const { json, bin } = gltfDocument(mesh, { name: "marker-external", material, buffer: { uri: "marker-external.bin" } });
  json.images = [{ uri: "marker-external-albedo.png" }];
  json.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
  json.textures = [{ sampler: 0, source: 0 }];
  write("models/marker-external.gltf", JSON.stringify(json, null, 1));
  write("models/marker-external.bin", bin);
  stats["models/marker-external.gltf"] = { triangles: mesh.indices.length / 3, vertices: mesh.positions.length, externalResources: ["marker-external.bin", "marker-external-albedo.png"] };
  // Diagonal orange / lime stripes with a violet border: easy to recognise on screen.
  write("models/marker-external-albedo.png", png(128, 128, (x, y) => {
    if (x < 8 || y < 8 || x > 119 || y > 119) return PALETTE.violet;
    return Math.floor((x + y) / 16) % 2 === 0 ? PALETTE.orange : PALETTE.lime;
  }));
  const missing = structuredClone(json);
  missing.buffers[0].uri = "missing-dependency.bin";
  missing.images = [];
  missing.textures = [];
  missing.materials = [markerMaterial];
  write("models/missing-dependency.gltf", JSON.stringify(missing, null, 1));
}

// Invalid GLB: valid 12-byte header, then a chunk whose declared length exceeds the file.
{
  const bad = Buffer.alloc(64, 0x5a);
  bad.write("glTF", 0, "ascii");
  bad.writeUInt32LE(2, 4);
  bad.writeUInt32LE(64, 8);
  bad.writeUInt32LE(4096, 12);
  bad.write("JSON", 16, "ascii");
  write("models/invalid.glb", bad);
}

// ---------- KTX2 (UASTC 4x4 solid-colour blocks) -------------------------------------------------
const expand5 = (v) => (v << 3) | (v >> 2);
const nearest5 = (target) => {
  let best = 0;
  for (let v = 0; v <= 30; v += 1) if (Math.abs(expand5(v) + 2 - target) < Math.abs(expand5(best) + 2 - target)) best = v;
  return best;
};
const ktxColour = (rgb) => rgb.map(nearest5);
const decodedColour = (bases) => bases.map((v) => expand5(v) + 2);

class BitWriter {
  constructor(size) {
    this.bytes = new Uint8Array(size);
    this.offset = 0;
  }
  put(value, count) {
    for (let i = 0; i < count; i += 1) {
      if ((value >>> i) & 1) this.bytes[this.offset >> 3] |= 1 << (this.offset & 7);
      this.offset += 1;
    }
  }
}
function uastcSolid([r5, g5, b5]) {
  const [r, g, b] = decodedColour([r5, g5, b5]);
  const w = new BitWriter(16);
  w.put(0x17, 5); // UASTC mode 8 (solid colour)
  w.put(r, 8); w.put(g, 8); w.put(b, 8); w.put(255, 8);
  w.put(1, 1); // ETC1 hint: differential mode
  w.put(0, 3); // ETC1 hint: intensity table 0 (-8, -2, +2, +8)
  w.put(2, 2); // ETC1 hint: selector +2
  w.put(r5, 5); w.put(g5, 5); w.put(b5, 5);
  return w.bytes;
}
function ktx2(levels) {
  const data = levels.map(({ size, colourAt }) => {
    const blocks = Math.max(1, size / 4);
    const bytes = new Uint8Array(blocks * blocks * 16);
    for (let by = 0; by < blocks; by += 1) for (let bx = 0; bx < blocks; bx += 1) bytes.set(uastcSolid(colourAt(bx, by)), (by * blocks + bx) * 16);
    return bytes;
  });
  const kv = Buffer.from(`KTXwriter\0${GENERATOR}\0`, "utf8");
  const headerSize = 80 + levels.length * 24;
  const dfdLength = 44;
  const kvdOffset = headerSize + dfdLength;
  // Each key/value entry is padded to 4 bytes and kvdByteLength includes the padding (KTX2 §3.11).
  const kvdLength = Math.ceil((4 + kv.length) / 4) * 4;
  let cursor = kvdOffset + kvdLength;
  const offsets = [];
  for (let i = levels.length - 1; i >= 0; i -= 1) {
    cursor = Math.ceil(cursor / 16) * 16;
    offsets[i] = cursor;
    cursor += data[i].length;
  }
  const buffer = Buffer.alloc(cursor);
  buffer.set([0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const u32 = (offset, value) => buffer.writeUInt32LE(value >>> 0, offset);
  const u64 = (offset, value) => { u32(offset, value); u32(offset + 4, 0); };
  // vkFormat 0 (Basis), typeSize 1, width, height, depth 0, layers 0, faces 1, levels, no supercompression
  [0, 1, levels[0].size, levels[0].size, 0, 0, 1, levels.length, 0].forEach((value, i) => u32(12 + i * 4, value));
  u32(48, headerSize); u32(52, dfdLength); u32(56, kvdOffset); u32(60, kvdLength); u64(64, 0); u64(72, 0);
  levels.forEach((_, i) => { u64(80 + i * 24, offsets[i]); u64(88 + i * 24, data[i].length); u64(96 + i * 24, data[i].length); });
  // Data format descriptor: KHR_DF_MODEL_UASTC (166), BT.709 primaries, sRGB transfer, 4x4 blocks,
  // 16 bytes per block, one 128-bit RGB sample.
  const d = headerSize;
  u32(d, dfdLength); u32(d + 4, 0); buffer.writeUInt16LE(2, d + 8); buffer.writeUInt16LE(40, d + 10);
  buffer.set([166, 1, 2, 0, 3, 3, 0, 0, 16, 0, 0, 0, 0, 0, 0, 0], d + 12);
  buffer.writeUInt16LE(0, d + 28); buffer[d + 30] = 127; buffer[d + 31] = 0; u32(d + 36, 0); u32(d + 40, 0xffffffff);
  u32(kvdOffset, kv.length); buffer.set(kv, kvdOffset + 4);
  levels.forEach((_, i) => buffer.set(data[i], offsets[i]));
  return buffer;
}

// Pattern: four quadrants (orange, lime, cobalt, white), each a checkerboard of its colour and a
// darker shade; smaller mip levels average it. Colours are the nearest values the ETC1 hint
// represents exactly, so every transcoder target decodes the same colours.
const shade = (rgb, f) => rgb.map((c) => Math.round(c * f));
const QUADRANTS = [PALETTE.orange, PALETTE.lime, PALETTE.cobalt, PALETTE.white].map((c) => [ktxColour(c), ktxColour(shade(c, 0.55))]);
const quadrantOf = (u, v) => (v < 0.5 ? (u < 0.5 ? 0 : 1) : u < 0.5 ? 2 : 3);
const average = (colours) => colours[0].map((_, i) => Math.round(colours.reduce((sum, c) => sum + decodedColour(c)[i], 0) / colours.length));
const ktxLevels = [64, 32, 16, 8, 4, 2, 1].map((size) => ({
  size,
  colourAt: (bx, by) => {
    const blocks = Math.max(1, size / 4);
    if (blocks === 1) return ktxColour(average(QUADRANTS.flat()));
    const quadrant = QUADRANTS[quadrantOf((bx + 0.5) / blocks, (by + 0.5) / blocks)];
    const cellBlocks = size >= 64 ? 2 : 1; // 8 px cells at 64, 4 px at 32
    if (size <= 16) return ktxColour(average(quadrant));
    return quadrant[(Math.floor(bx / cellBlocks) + Math.floor(by / cellBlocks)) % 2];
  },
}));
const pattern = ktx2(ktxLevels);
write("textures/pattern.ktx2", pattern);
write("textures/corrupted.ktx2", pattern.subarray(0, Math.floor(pattern.length * 0.6)));
write("textures/pattern.png", png(64, 64, (x, y) => {
  const quadrant = QUADRANTS[quadrantOf((x + 0.5) / 64, (y + 0.5) / 64)];
  return decodedColour(quadrant[(Math.floor(x / 8) + Math.floor(y / 8)) % 2]);
}));
stats["textures/pattern.ktx2"] = { format: "KTX2 / Basis Universal UASTC 4x4, no supercompression", width: 64, height: 64, levels: ktxLevels.length, colourSpace: "sRGB (DFD transfer function 2)" };

// ---------- Radiance HDR (RGBE, flat scanlines) --------------------------------------------------
function rgbe([r, g, b]) {
  const max = Math.max(r, g, b);
  if (max < 1e-32) return [0, 0, 0, 0];
  const exponent = Math.ceil(Math.log2(max) + 1e-9);
  const scale = 256 / 2 ** exponent;
  return [Math.min(255, Math.floor(r * scale)), Math.min(255, Math.floor(g * scale)), Math.min(255, Math.floor(b * scale)), exponent + 128];
}
{
  const width = 64, height = 32;
  const sun = { theta: Math.PI * 0.32, phi: Math.PI * 0.25 };
  const rim = { theta: Math.PI * 0.4, phi: -Math.PI * 0.75 };
  const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, Math.sin(a.theta) * Math.sin(b.theta) * Math.cos(a.phi - b.phi) + Math.cos(a.theta) * Math.cos(b.theta))));
  const pixels = Buffer.alloc(width * height * 4);
  let peak = 0;
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const p = { theta: ((y + 0.5) / height) * Math.PI, phi: ((x + 0.5) / width) * 2 * Math.PI - Math.PI };
    const up = Math.cos(p.theta);
    let colour = up > 0 ? [0.05 + 0.1 * up, 0.08 + 0.15 * up, 0.2 + 0.35 * up] : [0.03, 0.025, 0.02];
    const s = angle(p, sun);
    if (s < 0.22) colour = colour.map((c, i) => c + [24, 16, 9][i] * (1 - s / 0.22));
    const r = angle(p, rim);
    if (r < 0.3) colour = colour.map((c, i) => c + [0.6, 1.4, 5][i] * (1 - r / 0.3));
    peak = Math.max(peak, ...colour);
    pixels.set(rgbe(colour), (y * width + x) * 4);
  }
  const header = Buffer.from(`#?RADIANCE\n# ${GENERATOR}\nFORMAT=32-bit_rle_rgbe\nEXPOSURE=1.0\n\n-Y ${height} +X ${width}\n`, "ascii");
  write("environments/studio.hdr", Buffer.concat([header, pixels]));
  stats["environments/studio.hdr"] = { format: "Radiance RGBE, flat scanlines, equirectangular", width, height, peakValue: Number(peak.toFixed(2)) };
  write("environments/invalid.hdr", Buffer.from("This is not a Radiance HDR file.\n", "ascii"));
}

// ---------- manifest ------------------------------------------------------------------------------
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (name !== "manifest.json" && name !== "README.md") files.push(path);
  }
};
walk(out);
const manifest = {
  label: "TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION",
  generator: GENERATOR,
  provenance: "Original files generated from code in this repository. No third-party models, textures, images or HDR data.",
  licence: "Project-owned diagnostic fixtures (ZERO-TO); not for publication as creative material.",
  owner: "ZERO-TO project",
  reviewStatus: "diagnostic",
  files: Object.fromEntries(files.sort().map((path) => {
    const bytes = readFileSync(path);
    const key = relative(out, path).replaceAll("\\", "/");
    return [key, { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"), ...(stats[key] ?? {}) }];
  })),
};
write("manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`wrote ${files.length} fixtures to ${relative(root, out)}`);
