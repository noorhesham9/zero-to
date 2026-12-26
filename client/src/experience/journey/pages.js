import * as T from "three";
import { assetManager, assetRegistry } from "../assets/assetRuntime";
import { QUALITY_TIERS } from "../quality/profiles";
import { view } from "./core";

// The book's prepared artwork: one plate and four page designs for each
// composition, and the ZERO picture cut into depth layers.
const files = import.meta.glob("./media/book/*.webp", { query: "?url", import: "default", eager: true });
const town = import.meta.glob("./media/street/*.{webp,glb}", { query: "?url", import: "default", eager: true });
const plans = import.meta.glob("./media/street/*.json", { import: "default" });
const opened = import.meta.glob("./media/street/worlds/*.{webp,glb}", { query: "?url", import: "default", eager: true });
const ledger = import.meta.glob("./media/street/worlds/*.json", { import: "default" });
// Where the two marks hang that are placed by hand: on the board, x0 x1 y z0 z1.
const PLACES = {
  solarium: { x0: -5.12, x1: -3.82, y: 0.42, z0: 4.957, z1: 6.3 },
  interior: { x0: -5.0, x1: -4.08, y: -1.526, z0: 4.875, z1: 6.1 },
  salon: [1.75, 4.25, 11.41, -4.62, -2.04],
};
const ZERO = {
  set: "zero-set",
  a1: "zero-a1",
  a2: "zero-a2",
  a3: "zero-a3",
  zer: "zero-zer",
  o: "zero-o",
  hole: "zero-hole",
  mask: "zero-mask",
};
const SETS = {
  spread: { plate: "plate-desktop", left1: "left-1", right1: "right-1", left2: "left-2", right2: "right-2", ...ZERO },
  page: {
    plate: "plate-phone",
    left1: "phone-left-1",
    right1: "phone-right-1",
    left2: "phone-left-2",
    right2: "phone-right-2",
    ...ZERO,
    mask: "zero-mask-phone",
  },
};
// The second opening when the book leads to the street (the default). The
// blue hall keeps its own pages and is still there with ?ending=hall.
const MANIFESTO = {
  spread: { left2: "manifesto-left", right2: "manifesto-right" },
  page: { left2: "manifesto-phone-left", right2: "manifesto-phone-right" },
};
const PROVENANCE = {
  owner: "ZERO-TO",
  licence: "Owner-authorized integration; see ASSET-MANIFEST.md",
  reviewStatus: "pending-review",
};
export async function loadBook(scope, tier, signal, layout, ending) {
  const assets = assetManager.forScope(scope, signal, () => tier);
  function register(id, name, url, family, format, source) {
    if (assetRegistry.has(id)) return id;
    assetRegistry.register({
      id,
      label: name,
      version: "01",
      family,
      priority: 1,
      required: true,
      origin: "production",
      cache: "release",
      provenance: { source, ...PROVENANCE },
      variants: [{ id: name, tiers: QUALITY_TIERS, url, format }],
      ...(family === "model" ? { instancing: "clone" } : {}),
    });
    return id;
  }
  function texture(source, own) {
    const t = new T.Texture(source);
    t.flipY = false;
    t.colorSpace = T.NoColorSpace;
    t.userData.keep = true;
    t.needsUpdate = true;
    scope.onDispose(() => {
      t.dispose();
      if (own) source.close();
    });
    return t;
  }
  const out = {};
  const { plate, left1, right1 } = SETS[layout];
  const names = ending === "hall" ? SETS[layout] : { plate, left1, right1, ...MANIFESTO[layout] };
  const jobs = Object.entries(names).map(async ([key, name]) => {
    const id = register(
      "journey/book/" + name,
      name,
      files["./media/book/" + name + ".webp"],
      "image",
      "webp",
      "Owner's approved book references, see ASSET-MANIFEST.md",
    );
    // Bitmaps ignore the texture flip flag, so the copy is made upright here.
    const upright = await createImageBitmap((await assets.load(id)).bitmap, { imageOrientation: "flipY" });
    out[key] = texture(upright, true);
    out[key].anisotropy = 8;
  });
  if (ending !== "hall") {
    const suffix = layout === "page" ? "-portrait" : "";
    const from = "Own Blender scene of the approved billboard and street, see ASSET-MANIFEST.md";
    const street = (out.street = {});
    const load = (name, ext, family) =>
      assets.load(
        register("journey/street/" + name, name, town["./media/street/" + name + "." + ext], family, ext, from),
      );
    for (const [key, name] of Object.entries({
      board0: "board-0" + suffix,
      board1: "board-1" + suffix,
      ground0: "ground-0" + suffix,
      ground1: "ground-1" + suffix,
      ground2: "ground-2" + suffix,
      curve: "grade",
    }))
      jobs.push(
        load(name, "webp", "image").then(({ bitmap }) => {
          const t = (street[key] = texture(bitmap));
          // light maps and the grading table are read exactly as stored
          t.generateMipmaps = key.startsWith("ground");
          t.minFilter = t.generateMipmaps ? T.LinearMipmapLinearFilter : T.LinearFilter;
          if (t.generateMipmaps) t.anisotropy = 8;
        }),
      );
    jobs.push(
      load("street" + suffix, "glb", "model").then((model) => {
        const { object, dispose } = model.instantiate();
        street.model = object;
        scope.onDispose(dispose);
      }),
      plans["./media/street/street" + suffix + ".json"]().then((info) => {
        street.info = info;
      }),
      loadWorlds(street),
    );
  }
  // The four billboards and what is behind them: light atlases and models
  // from the approved scenes, the clients' own marks and posters.
  async function loadWorlds(street) {
    const from = "Own Blender scenes of the approved billboards; marks, posters and views from the clients' own material, see ASSET-MANIFEST.md";
    Object.assign(street, { maps: {}, models: {}, places: PLACES });
    const half = view.w < 760 || QUALITY_TIERS.indexOf(tier) > 1;
    const work = Object.entries(opened).map(async ([path, url]) => {
      const [, name, ext] = path.match(/([^/]+)\.(\w+)$/);
      const asset = await assets.load(register("journey/worlds/" + name, name, url, ext === "glb" ? "model" : "image", ext, from));
      if (ext === "glb") {
        const { object, dispose } = asset.instantiate();
        const parts = (street.models[name] = {});
        object.traverse((o) => {
          if (o.isMesh) parts[o.name] = o;
        });
        scope.onDispose(dispose);
        return;
      }
      let { bitmap } = asset;
      const big = bitmap.width > 1024 && !name.startsWith("farm"),
        shrink = half && big;
      if (shrink) bitmap = await createImageBitmap(bitmap, { resizeWidth: bitmap.width >> 1, resizeHeight: bitmap.height >> 1 });
      const t = (street.maps[name] = texture(bitmap, shrink));
      t.generateMipmaps = true;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.anisotropy = 8;
    });
    work.push(
      ledger["./media/street/worlds/light.json"]().then((x) => (street.light = x)),
      ledger["./media/street/worlds/w3-pieces.json"]().then((x) => (street.pieces = x)),
    );
    await Promise.all(work);
  }
  await Promise.all(jobs);
  return out;
}
