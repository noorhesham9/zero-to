import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { dirname, join, relative, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))

// Phase 02.5 static files with FIXED names (no content hash), which loaders need:
//   /vendor/basis/basis_transcoder.{js,wasm}  Basis Universal transcoder for KTX2Loader, copied
//       byte-for-byte from the installed three 0.173.0 (examples/jsm/libs/basis). Emitted in EVERY
//       build: it is runtime support for compressed textures, requested only when a KTX2 asset is
//       loaded (never by the initial entry). Served from our own origin, no CDN.
//   /__diagnostics-assets/**  diagnostic fixtures (scripts/generate-diagnostic-assets.mjs).
//       Dev server and the diagnostics build ONLY: the normal production build never contains them.
const BASIS_DIR = join(root, 'node_modules', 'three', 'examples', 'jsm', 'libs', 'basis')
const DIAGNOSTICS_DIR = join(root, 'diagnostics-assets')
const MIME = {
  '.js': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream', '.png': 'image/png', '.ktx2': 'image/ktx2', '.hdr': 'image/vnd.radiance', '.json': 'application/json',
}

const listFiles = (dir) => {
  if (!existsSync(dir)) return []
  const files = []
  const walk = (current) => {
    for (const name of readdirSync(current)) {
      const path = join(current, name)
      if (statSync(path).isDirectory()) walk(path)
      else files.push(relative(dir, path).replaceAll('\\', '/'))
    }
  }
  walk(dir)
  return files
}

function zeroToStaticFiles() {
  let mounts = []
  return {
    name: 'zero-to:static-files',
    configResolved(config) {
      const diagnostics = config.command === 'serve' || config.mode === 'diagnostics'
      mounts = [{ prefix: 'vendor/basis/', dir: BASIS_DIR, files: ['basis_transcoder.js', 'basis_transcoder.wasm'] }]
      if (diagnostics) mounts.push({ prefix: '__diagnostics-assets/', dir: DIAGNOSTICS_DIR, files: listFiles(DIAGNOSTICS_DIR) })
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\//, '')
        for (const mount of mounts) {
          if (!path.startsWith(mount.prefix)) continue
          const file = path.slice(mount.prefix.length)
          if (!mount.files.includes(file)) break
          const body = readFileSync(join(mount.dir, file))
          res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream')
          res.setHeader('Content-Length', String(body.length))
          res.end(body)
          return
        }
        next()
      })
    },
    generateBundle() {
      for (const mount of mounts) {
        for (const file of mount.files) this.emitFile({ type: 'asset', fileName: mount.prefix + file, source: readFileSync(join(mount.dir, file)) })
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), zeroToStaticFiles()],
})
