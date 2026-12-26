import * as T from "three";
import { ink, mesh, surface, shade, smooth, clamp } from "./core";
import { assetManager, assetRegistry } from "../assets/assetRuntime";
import { QUALITY_TIERS } from "../quality/profiles";
const sources = import.meta.glob("./media/*.webp", {
  query: "?url",
  import: "default",
  eager: true,
});
const TILES = Array.from({ length: 25 }, (_, i) => "tile-" + i);
// Layers cut from the owner's own reference pictures. Each composition has its
// own set; tablets keep the drawn walls and need none.
const REFS = {
  wide: ["left-wall", "right-wall", "ref-logo", "ref-floor"],
  phone: ["phone-left-wall", "phone-right-wall", "phone-logo", "phone-plate"],
  drawn: [],
};
export function compositionFor(aspect) {
  const wide = smooth(0.91, 1.66, aspect);
  if (wide >= 0.5) return "wide";
  return (1 - smooth(0.54, 0.91, aspect)) * (1 - wide) >= 0.5 ? "phone" : "drawn";
}
function register(name, family) {
  const id = "journey/" + name,
    tile = name.startsWith("tile-");
  if (!assetRegistry.has(id))
    assetRegistry.register({
      id,
      label: name,
      version: tile ? "02" : "01",
      family,
      ...(family === "texture" ? { role: "base-color" } : {}),
      priority: tile ? 1 : 0,
      required: true,
      origin: "production",
      cache: "release",
      provenance: {
        source: tile
          ? "Client campaign material from the owner's library, see ASSET-MANIFEST.md"
          : name === "forum"
            ? "Illustrative distant architecture, derived from the owner's reference"
            : "Cut from the owner's AI-made hero reference, see ASSET-MANIFEST.md",
        owner: "ZERO-TO",
        licence: "Owner-authorized integration; client publication rights not recorded",
        reviewStatus: "pending-review",
      },
      variants: [{ id: name, tiers: QUALITY_TIERS, url: sources["./media/" + name + ".webp"], format: "webp" }],
    });
  return id;
}
/** Managed textures of one hero composition, added to media.refs. */
export async function loadRefs(media, scope, tier, signal, kind) {
  const assets = assetManager.forScope(scope, signal, () => tier);
  await Promise.all(
    REFS[kind].map(async (name) => {
      if (media.refs[name]) return;
      const { texture } = await assets.load(register(name, "texture"));
      texture.userData.keep = true; // the asset manager owns it
      media.refs[name] = texture;
    }),
  );
}
// Ribbon strips: each band shows its sources uncropped, at their own aspect
// ratio, separated by a narrow gap. One item per band also carries live
// motion from the shared side-by-side portrait film (column 0, 1 or 2).
const BANDS = [
  { tiles: [16, 2, 3, 17, 4, 18, 1, 5, 0], movie: 2 },
  { tiles: [20, 6, 8, 21, 9, 24, 11, 22, 7, 10], movie: 9 },
  { tiles: [12, 23, 13, 19, 14, 15], movie: 12 },
];
const STRIP_H = 360,
  GAP = 14;
export async function loadMedia(scope, tier, signal, onItem = () => {}) {
  const assets = assetManager.forScope(scope, signal, () => tier);
  const images = await Promise.all(
    ["forum", ...TILES].map(async (name) => {
      const { bitmap } = await assets.load(register(name, "image"));
      onItem();
      return bitmap;
    }),
  );
  const forum = new T.Texture(images.shift());
  forum.colorSpace = T.SRGBColorSpace;
  forum.needsUpdate = true;
  forum.userData.keep = true;
  const tiles = images;
  const strips = BANDS.map(({ tiles: list, movie }, band) => {
    const width = list.reduce((sum, i) => sum + Math.round((tiles[i].width * STRIP_H) / tiles[i].height) + GAP, 0);
    let x = 0,
      slot = [0, 0];
    const tex = ink(width, STRIP_H, (g) => {
      g.fillStyle = "#05070f";
      g.fillRect(0, 0, width, STRIP_H);
      for (const i of list) {
        const w = Math.round((tiles[i].width * STRIP_H) / tiles[i].height);
        x += GAP / 2;
        g.drawImage(tiles[i], x, 0, w, STRIP_H);
        if (i === movie) slot = [x / width, (x + w) / width];
        x += w + GAP / 2;
      }
    });
    tex.userData.keep = true;
    return { tex, aspect: width / STRIP_H, slot, column: band };
  });
  const film = document.createElement("video");
  film.muted = true;
  film.playsInline = true;
  film.loop = true;
  film.preload = "none";
  film.src = new URL("./media/motion-portrait.mp4", import.meta.url).href;
  const tex = new T.VideoTexture(film);
  scope.onDispose(() => {
    film.pause();
    film.removeAttribute("src");
    film.load();
    tex.dispose();
    strips.forEach((s) => s.tex.dispose());
    forum.dispose();
  });
  tex.userData.keep = true;
  return { strips, film, tex, forum, refs: {} };
}
export function ribbon(root, media, index, point, count, width, tail = 0) {
  const mat = shade(
    `uniform sampler2D film;
uniform sampler2D strip;
uniform float phase, panels, offset, movie, throwLight, band, panelLen, aspect, column, tail, total;
uniform vec2 slot;
varying float vAlong;
void main(){
// Distance along the strip in band heights, so every source keeps its
// own aspect ratio regardless of the ribbon's curvature or width.
float s=(vAlong-(phase-offset)*panelLen)/aspect;
vec2 raw=vec2(s,.006+.988*v.y);
vec2 uv=vec2(fract(s),raw.y);
vec3 c=pow(textureGrad(strip,uv,dFdx(raw),dFdy(raw)).rgb,vec3(.45455));
if(movie>.5 && uv.x>slot.x && uv.x<slot.y){
 float local=(uv.x-slot.x)/(slot.y-slot.x);
 c=texture2D(film,vec2((column+local)/3.,raw.y)).rgb;
}
float h=min(v.y,1.-v.y);
c*=vec3(1.02,.96,1.05);
c+=blue*(.09+.08*sin(P.x*1.7));
// Glass strip: a bluish rim on both edges (brighter while thrown).
c+=vec3(.3,.62,1.)*bell(h,.03)*(.95+throwLight*.7)+vec3(.55,.8,1.)*bell(h,.012);
c*=band==2.?.52:band==1.?.9:1.;
if(!gl_FrontFacing)c*=.51;
// An optional fade at the strip's far end, where it would meet a wall.
float a=tail>0.?1.-smoothstep(tail,1.,vAlong/total):1.;
// See-through like the reference: the images at ~70%, the rim nearly solid.
a*=.68+.3*(1.-smoothstep(0.,.06,h));
gl_FragColor=vec4(c,a);}`,
    {
      strip: media.strips[index].tex,
      film: media.tex,
      aspect: media.strips[index].aspect,
      slot: new T.Vector2(...media.strips[index].slot),
      column: media.strips[index].column,
      panelLen: 1,
      phase: 0,
      panels: count,
      band: index,
      offset: [-2.28, 1.7, 0.3][index],
      movie: 0,
      throwLight: 0,
      tail,
      total: 1,
    },
    { transparent: true, depthWrite: false },
  );
  const geo = surface(160, 1, (u, v) => {
    const [x, y, z, scale = 1] = point(u);
    return [x, y + width * scale * (v - 0.5), z];
  });
  // Arc length in units of the local band height, per column of vertices.
  {
    const pos = geo.attributes.position,
      columns = geo.parameters.widthSegments + 1,
      along = new Float32Array(pos.count);
    const top = new T.Vector3(),
      bottom = new T.Vector3(),
      mid = new T.Vector3(),
      last = new T.Vector3();
    let total = 0,
      lastHeight = 0;
    for (let j = 0; j < columns; j++) {
      top.fromBufferAttribute(pos, j);
      bottom.fromBufferAttribute(pos, j + columns);
      const height = top.distanceTo(bottom);
      mid.addVectors(top, bottom).multiplyScalar(0.5);
      if (j) total += mid.distanceTo(last) / (0.5 * (height + lastHeight));
      last.copy(mid);
      lastHeight = height;
      along[j] = along[j + columns] = total;
    }
    geo.setAttribute("along", new T.BufferAttribute(along, 1));
    mat.uniforms.panelLen.value = total / count;
    mat.uniforms.total.value = total;
  }
  mat.vertexShader =
    "attribute float along; varying float vAlong;" + mat.vertexShader.replace("v=uv;", "v=uv;vAlong=along;");
  const o = mesh(root, geo, mat);
  const base = [0.57, -0.34, 0.43][index];
  let phase = 0,
    speed = base,
    drag = false,
    coast = false,
    hover = 0;
  const scale = geo.attributes.position;
  const original = scale.array.slice();
  const stride = geo.parameters.widthSegments + 1;
  let remaining = 0;
  const state = {
    o,
    index,
    base,
    over: false,
    get speed() {
      return speed;
    },
    get phase() {
      return phase;
    },
    get coast() {
      return coast;
    },
    grab() {
      remaining = 0;
      drag = true;
      coast = false;
      speed = 0;
    },
    shift(n, v) {
      phase += n;
      speed = Math.max(-18, Math.min(v, 18));
    },
    release(v = speed) {
      drag = false;
      speed = Math.max(-18, Math.min(v, 18));
      coast = true;
    },
    nudge(sign) {
      remaining += sign;
      speed = 0;
      coast = false;
    },
    tick(dt, enabled) {
      if (remaining) {
        const step = !enabled || Math.abs(remaining) < 0.001 ? remaining : remaining * (1 - Math.exp(-dt * 10));
        phase += step;
        remaining -= step;
      }
      const aim = enabled ? base : 0;
      const h = state.over || drag ? 1 : 0;
      hover += (h - hover) * (1 - Math.exp(-dt * 9));
      if (!drag) {
        if (!enabled) {
          speed = 0;
          coast = false;
        }
        if (coast) {
          const decay = Math.exp(-dt * 2.35);
          phase += (speed * (1 - decay)) / 2.35;
          speed *= decay;
          if (Math.abs(speed) < 0.045) coast = false;
        } else {
          const target = aim * (1 - 0.6 * hover),
            d = Math.exp(-dt * 3.5);
          phase += target * dt + ((speed - target) * (1 - d)) / 3.5;
          speed = target + (speed - target) * d;
        }
      }
      if (Math.abs(o.userData.zoom - hover) > 0.0002 || o.userData.zoom === undefined) {
        for (let j = 0; j < stride; j++) {
          const top = original[3 * j + 1],
            bottom = original[3 * (j + stride) + 1];
          const grow = (top - bottom) * 0.036 * hover;
          scale.setY(j, top + grow);
          scale.setY(j + stride, bottom - grow);
        }
        scale.needsUpdate = true;
        o.scale.x = 1 + 0.05 * hover;
        o.userData.zoom = hover;
      }
      mat.uniforms.phase.value = phase % (mat.uniforms.aspect.value / mat.uniforms.panelLen.value);
      mat.uniforms.movie.value = media.film.readyState >= 2 ? 1 : 0;
      mat.uniforms.throwLight.value = enabled ? clamp(Math.abs(speed) / 12) : 0;
    },
  };
  return state;
}
