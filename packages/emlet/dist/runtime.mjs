// Protected portable engine bootstrap.


import { openRom } from "./internal/press/rom.mjs"
const manifest = {"format":"emlet/press-rom/v1","id":"facade-runtime","revision":"edf5bd50a423f998416d62f9edbf877c5bcc5cc904359c2c17185a40ce121f69","sections":[{"artifact":{"bytes":14326,"id":"engine","sha256":"394e64bcb154da0107c57dad0c46626095b8e31b7df0249d71538b4798208cfa"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"facade-runtime/engine","version":"edf5bd50a423f998416d62f9edbf877c5bcc5cc904359c2c17185a40ce121f69/edf5bd50a423f998416d62f9edbf877c5bcc5cc904359c2c17185a40ce121f69","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"cdc9f819a0b720169bef99d1eb9b9f7a","pepper":"644b6e478cbc0f57cb632d4645742930"},{"name":"shell","salt":"9d08590251345a6c120e71519fd84c74","pepper":"c4940b5863af8e6b68f2231aebb7af48"},{"name":"core","salt":"1cf89b9c21fb0bd1ec5225934cb68174","pepper":"9de2033be96e4743bba10214ad54d4b9"}],"pressBytes":14326,"pressSha256":"394e64bcb154da0107c57dad0c46626095b8e31b7df0249d71538b4798208cfa","compressedBytes":13212,"compressedSha256":"55b32fc47d3a2ee66966ed1f6164ffa6f8aa0a16d6481bbed1d6c5ea6f957e4b","rawBytes":38756,"rawSha256":"edf5bd50a423f998416d62f9edbf877c5bcc5cc904359c2c17185a40ce121f69"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":38756,"rawSha256":"edf5bd50a423f998416d62f9edbf877c5bcc5cc904359c2c17185a40ce121f69","revision":"edf5bd50a423f998416d62f9edbf877c5bcc5cc904359c2c17185a40ce121f69","source":"emlet-v2/runtime.mjs"}],"version":1,"rootSha256":"191a808aa6f7765a9699ec6ade33315da7836f4ec8e45e4a3fadff521b9bb5cc"}
const digest = async bytes => {
  const value = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(value), byte =>
    byte.toString(16).padStart(2, '0')).join('')
}
async function read() {
  const url = new URL("./protected/facade-runtime.press", import.meta.url)
  if (globalThis.process?.versions?.node) {
    const host = await import('node:fs/promises')
    return host.readFile(url)
  }
  const response = await fetch(url)
  if (!response.ok) throw Error('Protected engine acquisition failed')
  return new Uint8Array(await response.arrayBuffer())
}
const rom = await openRom({ manifest, read, sha256: digest,
  manifestSha256: "191a808aa6f7765a9699ec6ade33315da7836f4ec8e45e4a3fadff521b9bb5cc" })
const module = {
  exports: {},
  url: import.meta.url,
  import(specifier) {
    return import(new URL(specifier, import.meta.url).href)
  },
}
const engine = await rom.execute('engine', {
  authorize: section => section.id === 'engine',
  imports: {}, module })
await rom.dispose()
export const assetOrigins = engine.assetOrigins
export const createRuntime = engine.createRuntime
