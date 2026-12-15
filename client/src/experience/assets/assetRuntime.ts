// Application Asset Manager (Phase 02.5). Imported only by the lazy renderer runtime and by the
// diagnostics laboratories: never by the initial entry. Family loaders are separate lazy chunks,
// downloaded the first time an asset of that family is requested.
//
// The registry accepts diagnostic assets only in the development server and the diagnostics build;
// the normal production registry rejects them. No production creative asset exists yet (Phase 03).

import { AssetManager, type LoaderModules } from "./AssetManager";
import { AssetRegistry } from "./AssetRegistry";

const loaders: LoaderModules = {
  model: async () => (await import("./loaders/modelLoader")).default,
  texture: async () => (await import("./loaders/textureLoader")).default,
  environment: async () => (await import("./loaders/environmentLoader")).default,
  image: async () => (await import("./loaders/imageLoader")).default,
};

export const assetRegistry = new AssetRegistry({ allowDiagnostic: import.meta.env.DEV || import.meta.env.MODE === "diagnostics" });
export const assetManager = new AssetManager({ registry: assetRegistry, loaders });
