// Lightweight, dependency-free bundle measurement (Phase 02.1).
//
// Runs a normal production build through Vite's JavaScript API, records the module graph
// that Rollup reports for each output chunk, then measures what actually ships:
//   - initial JS and CSS (entry chunk + its static imports), raw and gzip (level 9)
//   - dynamic (lazy) chunks
//   - emitted hashed assets (src imports) and copied public/ files, listed separately
//   - total dist size (NOT the same as initial transfer)
//   - npm packages present in the initial graph
// It fails (exit 1) if a future cinematic or test-only package reaches the initial entry or the
// initial JS+CSS exceeds the hard budget (Phase 00: about 250 KB gzip), and flags (exit 2) an
// increase above the review threshold against bundle-baseline.json.
// Phase 02.2 added an approximate per-package attribution of the initial JavaScript.
// Phase 02.3 added, for the lazy renderer runtime: per-chunk packages, the transfer when the
// renderer activates (runtime chunk + its static imports), a duplicate three.js runtime check,
// and checks that diagnostics-only modules and unused helpers (stats-gl, three-mesh-bvh) are
// absent from the production output. The baseline is never rebased automatically.
// Report: reports/bundle-report.json (git-ignored).

import { build } from "vite";
import { gzipSync } from "node:zlib";
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const baseline = JSON.parse(readFileSync(join(root, "scripts", "bundle-baseline.json"), "utf8"));

// Packages that must never be in the initial entry graph during the foundation phases.
const FORBIDDEN_INITIAL = [
  "three", "@react-three/fiber", "@react-three/drei", "gsap", "zustand",
  "vitest", "@vitest", "@playwright/test", "playwright", "playwright-core", "typescript",
];

const chunks = [];
await build({
  root,
  logLevel: "warn",
  plugins: [{
    name: "zero-to:collect-graph",
    generateBundle(_options, bundle) {
      for (const output of Object.values(bundle)) {
        if (output.type !== "chunk") continue;
        chunks.push({
          fileName: output.fileName,
          isEntry: output.isEntry,
          isDynamicEntry: output.isDynamicEntry,
          imports: output.imports,
          dynamicImports: output.dynamicImports,
          css: [...(output.viteMetadata?.importedCss ?? [])],
          assets: [...(output.viteMetadata?.importedAssets ?? [])],
          modules: Object.keys(output.modules),
          moduleCode: Object.entries(output.modules).map(([id, info]) => [id, info.code ?? ""]),
        });
      }
    },
  }],
});

const sizeOf = (file) => {
  const buffer = readFileSync(join(dist, file));
  return { file, raw: buffer.length, gzip: gzipSync(buffer, { level: 9 }).length };
};
const packageOf = (id) => {
  const match = id.replace(/\\/g, "/").match(/node_modules\/((?:@[^/]+\/)?[^/]+)/);
  return match ? match[1] : null;
};

// Initial graph = entry chunks and everything they import statically.
const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
const initial = new Set();
const visit = (name) => {
  if (initial.has(name)) return;
  initial.add(name);
  for (const next of byName.get(name)?.imports ?? []) visit(next);
};
chunks.filter((chunk) => chunk.isEntry).forEach((chunk) => visit(chunk.fileName));

const initialChunks = [...initial].map((name) => byName.get(name));
const initialJs = initialChunks.map((chunk) => sizeOf(chunk.fileName));
const initialCss = [...new Set(initialChunks.flatMap((chunk) => chunk.css))].map(sizeOf);
const chunkPackages = (chunk) => [...new Set(chunk.modules.map(packageOf).filter(Boolean))].sort();
const dynamicChunks = chunks
  .filter((chunk) => !initial.has(chunk.fileName))
  .map((chunk) => ({ ...sizeOf(chunk.fileName), dynamicEntry: chunk.isDynamicEntry, packages: chunkPackages(chunk) }));

// Transfer when the renderer activates: the runtime chunk and every chunk it imports statically
// that is not already part of the initial entry.
const closure = (name, seen = new Set()) => {
  if (seen.has(name) || initial.has(name)) return seen;
  seen.add(name);
  for (const next of byName.get(name)?.imports ?? []) closure(next, seen);
  return seen;
};
const runtimeChunk = chunks.find((chunk) => chunk.isDynamicEntry && chunk.modules.some((id) => /experience[\\/]rendering[\\/]RendererRuntime\.tsx$/.test(id)));
const runtimeFiles = runtimeChunk ? [...closure(runtimeChunk.fileName)].map(sizeOf) : [];

// One three.js runtime: every bundled three module must come from the same package directory.
const threeRoots = [...new Set(chunks.flatMap((chunk) => chunk.modules)
  .map((id) => id.replace(/\\/g, "/").match(/^(.*node_modules\/three)\//)?.[1])
  .filter(Boolean))];
const threeVersion = JSON.parse(readFileSync(join(root, "node_modules", "three", "package.json"), "utf8")).version;
const allPackages = [...new Set(chunks.flatMap(chunkPackages))].sort();
const FORBIDDEN_ANYWHERE = ["stats-gl", "three-mesh-bvh"];
const forbiddenAnywhere = allPackages.filter((name) => FORBIDDEN_ANYWHERE.includes(name));
// Diagnostics-only source must never reach the normal production build.
const diagnosticModules = chunks.flatMap((chunk) => chunk.modules)
  .filter((id) => /experience[\\/]diagnostics[\\/](scenes[\\/]|diagnosticScenes)|features[\\/]render-lab[\\/]/.test(id))
  .map((id) => relative(root, id).replace(/\\/g, "/"));
// Approximate attribution: rendered code of each module in the initial chunks, grouped by
// package (application source counted as "(app)"), gzipped per group. Group gzip sizes do not
// add up exactly to the chunk size because compression works across the whole file.
const groups = new Map();
for (const chunk of initialChunks) {
  for (const [id, code] of chunk.moduleCode) {
    const key = packageOf(id) ?? (id.replace(/\\/g, "/").includes("/src/") ? "(app)" : "(other)");
    groups.set(key, (groups.get(key) ?? "") + code);
  }
}
const attribution = [...groups].map(([name, code]) => ({ name, raw: Buffer.byteLength(code), gzip: gzipSync(code, { level: 9 }).length }))
  .sort((a, b) => b.gzip - a.gzip);
const initialPackages = [...new Set(initialChunks.flatMap((chunk) => chunk.modules.map(packageOf)).filter(Boolean))].sort();

const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : [relative(dist, path).replace(/\\/g, "/")];
});
const files = walk(dist);
const publicNames = new Set(readdirSync(join(root, "public"), { recursive: true }).map((f) => String(f).replace(/\\/g, "/")));
const emittedAssets = files.filter((file) => file.startsWith("assets/") && !/\.(js|css)$/.test(file)).map(sizeOf);
const publicCopied = files.filter((file) => publicNames.has(file)).map((file) => ({ file, raw: statSync(join(dist, file)).size }));
const totalDist = files.reduce((sum, file) => sum + statSync(join(dist, file)).size, 0);

const sum = (list, key) => list.reduce((total, item) => total + item[key], 0);
const report = {
  generatedAt: new Date().toISOString(),
  initial: {
    js: initialJs, css: initialCss,
    jsRaw: sum(initialJs, "raw"), jsGzip: sum(initialJs, "gzip"),
    cssRaw: sum(initialCss, "raw"), cssGzip: sum(initialCss, "gzip"),
    packages: initialPackages,
    attribution,
  },
  dynamicChunks,
  rendererActivation: {
    chunks: runtimeFiles,
    raw: sum(runtimeFiles, "raw"),
    gzip: sum(runtimeFiles, "gzip"),
  },
  three: { version: threeVersion, runtimeCopies: threeRoots.map((path) => relative(root, path).replace(/\\/g, "/")) },
  packagesInAnyChunk: allPackages,
  diagnosticModulesInProduction: diagnosticModules,
  emittedAssets,
  publicCopied: { count: publicCopied.length, bytes: sum(publicCopied, "raw"), files: publicCopied },
  totalDistBytes: totalDist,
};
report.initial.jsCssGzip = report.initial.jsGzip + report.initial.cssGzip;

mkdirSync(join(root, "reports"), { recursive: true });
writeFileSync(join(root, "reports", "bundle-report.json"), JSON.stringify(report, null, 2));

const kb = (bytes) => `${(bytes / 1000).toFixed(2)} kB`;
console.log("\nInitial entry (loaded on first visit)");
for (const item of [...initialJs, ...initialCss]) console.log(`  ${item.file.padEnd(34)} ${kb(item.raw).padStart(10)} raw  ${kb(item.gzip).padStart(10)} gzip-9`);
console.log(`  JS + CSS gzip-9: ${kb(report.initial.jsCssGzip)}  (baseline ${kb(baseline.jsCssGzip)}, ${baseline.source})`);
console.log(`  npm packages in initial graph: ${initialPackages.join(", ") || "none"}`);
console.log(`  approximate attribution (gzip-9 per group): ${attribution.map((a) => `${a.name} ${kb(a.gzip)}`).join(", ")}`);
console.log(`\nDynamic chunks: ${dynamicChunks.length ? "" : "none"}`);
for (const chunk of dynamicChunks) console.log(`  ${chunk.file.padEnd(34)} ${kb(chunk.raw).padStart(10)} raw  ${kb(chunk.gzip).padStart(10)} gzip-9  [${chunk.packages.join(", ") || "app only"}]`);
console.log(`Renderer activation transfer (lazy, not initial): ${kb(report.rendererActivation.gzip)} gzip-9 in ${runtimeFiles.length} chunk(s)`);
console.log(`three.js ${threeVersion}: ${threeRoots.length} runtime cop${threeRoots.length === 1 ? "y" : "ies"} bundled (${report.three.runtimeCopies.join(", ") || "none"})`);
console.log(`Emitted src assets (lazy images etc.): ${emittedAssets.length} files, ${kb(sum(emittedAssets, "raw"))}`);
console.log(`Copied public/ files: ${publicCopied.length} files, ${kb(report.publicCopied.bytes)} (served on request, not preloaded)`);
console.log(`Total dist size: ${kb(totalDist)} (not the initial transfer size)`);
console.log("Report: reports/bundle-report.json\n");

const leaked = initialPackages.filter((name) => FORBIDDEN_INITIAL.some((forbidden) => name === forbidden || name.startsWith(`${forbidden}/`)));
if (leaked.length) {
  console.error(`FAIL: foundation or test packages in the initial entry: ${leaked.join(", ")}`);
  process.exit(1);
}
if (threeRoots.length > 1) {
  console.error(`FAIL: more than one three.js runtime bundled: ${report.three.runtimeCopies.join(", ")}`);
  process.exit(1);
}
if (forbiddenAnywhere.length) {
  console.error(`FAIL: unverified helper packages bundled: ${forbiddenAnywhere.join(", ")}`);
  process.exit(1);
}
if (diagnosticModules.length) {
  console.error(`FAIL: diagnostics-only modules in the production build: ${diagnosticModules.join(", ")}`);
  process.exit(1);
}
if (report.initial.jsCssGzip > baseline.hardBudgetJsCssGzip) {
  console.error(`FAIL: initial JS+CSS gzip ${kb(report.initial.jsCssGzip)} exceeds the hard budget ${kb(baseline.hardBudgetJsCssGzip)}.`);
  process.exit(1);
}
const increase = report.initial.jsCssGzip / baseline.jsCssGzip - 1;
if (increase > baseline.reviewThreshold) {
  console.error(`REVIEW: initial JS+CSS gzip grew ${(increase * 100).toFixed(1)}% (threshold ${baseline.reviewThreshold * 100}%).`);
  process.exit(2);
}
console.log(`OK: no forbidden packages in the initial entry; within the ${kb(baseline.hardBudgetJsCssGzip)} budget; change vs baseline ${(increase * 100).toFixed(2)}%.`);
