import { build } from 'esbuild'
import { copyFile, mkdir } from 'node:fs/promises'
const dir='public/vendor/voz/'
await mkdir(dir,{recursive:true})
const vad='node_modules/@ricky0123/vad-web/dist/'
const ort='node_modules/onnxruntime-web/dist/'
for (const f of ['vad.worklet.bundle.min.js','silero_vad_v5.onnx']) await copyFile(vad+f,dir+f)
for (const f of ['ort-wasm-simd-threaded.wasm','ort-wasm-simd-threaded.mjs']) await copyFile(ort+f,dir+f.replace('ort-wasm-simd-threaded.mjs','ort.js'))
await build({stdin:{contents:"export { MicVAD } from '@ricky0123/vad-web/dist/real-time-vad.js'",resolveDir:process.cwd()},format:'esm',bundle:true,minify:true,outfile:dir+'silero.js'})
await copyFile('node_modules/livekit-client/LICENSE',dir+'livekit-LICENSE.txt')
await copyFile(vad+'bundle.min.js.LICENSE.txt',dir+'vad-NOTICES.txt')
await build({entryPoints:['node_modules/livekit-client/dist/livekit-client.esm.mjs'],format:'esm',minify:true,outfile:dir+'livekit.js'})
await build({entryPoints:['node_modules/@livekit/krisp-noise-filter/dist/index.js'],format:'esm',minify:true,outfile:dir+'krisp.js'})
