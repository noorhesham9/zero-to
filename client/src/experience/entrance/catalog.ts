import type { AssetDefinition } from "../assets/contracts";
import { QUALITY_TIERS } from "../quality/profiles";
import aghnam from "../../assets/campaigns/aghnam.webp";
import efreshha from "../../assets/campaigns/efreshha.webp";
import estate from "../../assets/campaigns/estate.webp";
import monstel from "../../assets/campaigns/monstel.webp";
import proof from "./proof.jpg";
import dusk from "./dusk.webp";
const files = [
  [
    "aghnam",
    aghnam,
    88658,
    "6b798a667c9c471b8947952045deb6d91d361abf18043ccf727b59bcd85b8ea9",
    760,
    760,
  ],
  [
    "efreshha",
    efreshha,
    56578,
    "fbb09f38c1172b9e9635c348900faf1d0c8a7decae42ae6b99eb2e52e37ea045",
    760,
    760,
  ],
  [
    "estate",
    estate,
    67794,
    "f047c4ffd04f0db74bbe5529d423e3565d3cbdc77d7234225a037ed8cb025b70",
    760,
    760,
  ],
  [
    "monstel",
    monstel,
    64904,
    "54a2ce3460e04aeb317d5915726830fb6b832e89ebed550a548d813fe9a0ce27",
    760,
    760,
  ],
  [
    "proof",
    proof,
    48932,
    "ca6b9268ccbefe1b8016b4950febecd186a87973465741dcc58af63735c45f25",
    312,
    364,
  ],
  [
    "dusk",
    dusk,
    1136240,
    "760a40d2233b314dcd94a3d9fe27ca53b04214a73951f9d7805b0afb4e36de69",
    1942,
    809,
  ],
] as const;
export const catalog: AssetDefinition[] = files.map(
  ([name, url, bytes, sha256, width, height]) => {
    const scene = name === "proof" || name === "dusk";
    const info = {
      id: "origin/" + name,
      version: sha256,
      label: "Origin " + name,
      priority: 0,
      required: true,
      cache: "release",
      origin: "production",
      provenance: {
        source: scene
          ? name === "proof"
            ? "Provisional arrival render crop"
            : "Generated concept sky, lossless WebP"
          : "ZERO-TO campaign thumbnail / " + name,
        owner: "ZERO-TO",
        licence: "Owner-authorized milestone use",
        reviewStatus: "approved",
      },
    } as const;
    const base = {
      id: "original",
      url,
      tiers: QUALITY_TIERS,
      bytes,
      sha256,
      width,
      height,
    };
    // The frozen shader samples encoded RGB directly. Do not decode a second time.
    if (name === "dusk")
      return {
        ...info,
        family: "texture",
        role: "data",
        variants: [{ ...base, format: "webp" }],
      };
    return {
      ...info,
      family: "image",
      variants: [{ ...base, format: name === "proof" ? "jpeg" : "webp" }],
    };
  },
);
