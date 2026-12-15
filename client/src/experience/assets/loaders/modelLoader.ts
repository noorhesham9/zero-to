// Model loader (Phase 02.5). LAZY MODULE (imports three's GLTFLoader).
//
// GLB: one fetch, then GLTFLoader.parseAsync.
// glTF (JSON): the document is fetched, its RELATIVE external buffers and images are resolved against
// the document URL and fetched by the Asset Manager (progress, cancellation, retry), handed to
// GLTFLoader through blob: URLs, which are revoked afterwards. A missing dependency fails the asset
// with "dependency-missing" before parsing starts, so nothing partial is created.
// Poster variants (Lite): a flat image texture instead of geometry.
//
// Ownership: geometries, materials and textures of the parsed template are tracked by the asset
// entry and disposed with it. instantiate() clones the hierarchy and SHARES those resources.

import { LoadingManager, Material, Mesh, Texture, type BufferGeometry, type Object3D } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { LoaderContext, LoadedAssetResult } from "../AssetManager";
import type { LoadedModel, LoadedPoster, ModelInstance } from "../values";
import { AssetLoadError } from "../contracts";
import { loadTextureFromContext } from "./textureLoader";
import { assetManagerInstanceCounter } from "./instanceCounter";

interface GltfJson {
  buffers?: Array<{ uri?: string }>;
  images?: Array<{ uri?: string }>;
}

const isExternal = (uri: string | undefined): uri is string => !!uri && !uri.startsWith("data:") && !/^[a-z][a-z0-9+.-]*:/i.test(uri);

function collect(root: Object3D) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  let meshes = 0;
  let triangles = 0;
  let vertices = 0;
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    meshes += 1;
    geometries.add(mesh.geometry);
    const count = mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count;
    triangles += count / 3;
    vertices += mesh.geometry.attributes.position.count;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      materials.add(material);
      for (const value of Object.values(material)) if (value instanceof Texture) textures.add(value);
    }
  });
  return { geometries, materials, textures, meshes, triangles, vertices };
}

function geometryBytes(geometry: BufferGeometry) {
  let bytes = geometry.index ? geometry.index.array.byteLength : 0;
  for (const attribute of Object.values(geometry.attributes)) bytes += (attribute.array as ArrayBufferView).byteLength;
  return bytes;
}

export default async function loadModel(context: LoaderContext): Promise<LoadedAssetResult<LoadedModel | LoadedPoster>> {
  if (context.variant.format === "poster") {
    const poster = await loadTextureFromContext(context, "base-color");
    const texture = poster.value;
    return {
      ...poster,
      value: { kind: "poster", texture: texture.texture, width: texture.width, height: texture.height },
      facts: { ...poster.facts, variant: "poster" },
    };
  }

  const document = await context.fetch(context.url);
  const documentBytes = document.buffer.byteLength;
  let dependencyBytes = 0;
  const basePath = context.url.slice(0, context.url.lastIndexOf("/") + 1);
  const blobUrls = new Map<string, string>();
  let data: ArrayBuffer | string = document.buffer;
  const dependencies: string[] = [];

  try {
    if (context.variant.format === "gltf") {
      const text = new TextDecoder().decode(document.buffer);
      let json: GltfJson;
      try {
        json = JSON.parse(text) as GltfJson;
      } catch (error) {
        throw new AssetLoadError("decode", `Invalid glTF JSON in ${context.url}: ${String(error)}`, { assetId: context.definition.id, url: context.url });
      }
      const uris = [...(json.buffers ?? []), ...(json.images ?? [])].map((item) => item.uri).filter(isExternal);
      const unique = [...new Set(uris)];
      const fetched = await Promise.all(
        unique.map(async (uri) => {
          const absolute = context.resolveUrl(uri, context.url);
          try {
            return { uri, absolute, bytes: await context.fetch(absolute) };
          } catch (error) {
            if (error instanceof AssetLoadError && error.code === "http") {
              throw new AssetLoadError("dependency-missing", `Missing glTF dependency "${uri}" of ${context.definition.id} (HTTP ${error.detail.status})`, {
                assetId: context.definition.id,
                url: absolute,
                status: error.detail.status,
              });
            }
            throw error;
          }
        }),
      );
      for (const { uri, absolute, bytes } of fetched) {
        dependencyBytes += bytes.buffer.byteLength;
        const url = URL.createObjectURL(new Blob([bytes.buffer]));
        blobUrls.set(basePath + uri, url);
        blobUrls.set(absolute, url);
        dependencies.push(uri);
      }
      data = text;
    }

    context.stage("decoding");
    const manager = new LoadingManager();
    manager.setURLModifier((url) => blobUrls.get(url) ?? url);
    const gltf = await new GLTFLoader(manager).parseAsync(data, basePath);
    context.throwIfCancelled();
    context.stage("preparing");

    const template = gltf.scene;
    template.name = context.definition.id;
    const found = collect(template);
    let bytes = 0;
    for (const geometry of found.geometries) {
      context.track(geometry, "geometry");
      bytes += geometryBytes(geometry);
    }
    for (const material of found.materials) context.track(material, "material");
    for (const texture of found.textures) {
      context.track(texture, "texture");
      const image = texture.image as { width?: number; height?: number } | undefined;
      bytes += Math.round((image?.width ?? 0) * (image?.height ?? 0) * 4 * (4 / 3));
    }
    const bitmaps = [...found.textures].map((texture) => texture.image).filter((image): image is ImageBitmap => typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap);

    const instantiate = (options?: { uniqueMaterials?: boolean }): ModelInstance => {
      const object = template.clone(true);
      const unique: Material[] = [];
      if (options?.uniqueMaterials) {
        object.traverse((child) => {
          const mesh = child as Mesh;
          if (!mesh.isMesh) return;
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map((material) => {
                const copy = material.clone();
                unique.push(copy);
                return copy;
              })
            : (() => {
                const copy = (mesh.material as Material).clone();
                unique.push(copy);
                return copy;
              })();
        });
      }
      assetManagerInstanceCounter.created += 1;
      let disposed = false;
      return {
        object,
        dispose: () => {
          if (disposed) return;
          disposed = true;
          object.removeFromParent();
          for (const material of unique) material.dispose();
          assetManagerInstanceCounter.disposed += 1;
        },
      };
    };

    return {
      value: {
        kind: "model",
        template,
        instantiate,
        stats: { meshes: found.meshes, geometries: found.geometries.size, materials: found.materials.size, textures: found.textures.size, triangles: found.triangles, vertices: found.vertices },
      },
      bytesEstimate: bytes,
      dispose: () => {
        for (const bitmap of bitmaps) bitmap.close();
      },
      facts: {
        format: context.variant.format.toUpperCase(),
        triangles: found.triangles,
        vertices: found.vertices,
        meshes: found.meshes,
        textures: found.textures.size,
        externalDependencies: dependencies,
        transferBytes: documentBytes + dependencyBytes,
        dependencyBytes,
      },
    };
  } finally {
    for (const url of new Set(blobUrls.values())) URL.revokeObjectURL(url);
  }
}
