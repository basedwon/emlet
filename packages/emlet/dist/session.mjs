// Protected portable engine bootstrap.


import { openRom } from "./internal/press/rom.mjs"
const manifest = {"format":"emlet/press-rom/v1","id":"facade-session","revision":"a056ce9665ef401782f5ad414b0291c963380a00aa26000a8fe488e6d6e76280","sections":[{"artifact":{"bytes":3413,"id":"engine","sha256":"247d66f23bf5aeb1074bd8b02275198e26249ef1c659c1f6afda7d5d46824fdd"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"facade-session/engine","version":"a056ce9665ef401782f5ad414b0291c963380a00aa26000a8fe488e6d6e76280/a056ce9665ef401782f5ad414b0291c963380a00aa26000a8fe488e6d6e76280","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"f59a3d3a430ad720ddca4dd37e8f6f7e","pepper":"43d92e930acfa64777624d329f6db0db"},{"name":"shell","salt":"c118f2bc2a7317d8d414239a08a0c2b8","pepper":"4fcdcd244a49c631b1078d4f3cdcfb84"},{"name":"core","salt":"dfe865d811509ba60446538938217e71","pepper":"352145f592fe4e26a82150ddc1df7811"}],"pressBytes":3413,"pressSha256":"247d66f23bf5aeb1074bd8b02275198e26249ef1c659c1f6afda7d5d46824fdd","compressedBytes":2299,"compressedSha256":"d5524c2bc43e84f4bc8a3e9e865f52bc0f43e7846555ee1aa0758f8fc7feea58","rawBytes":6432,"rawSha256":"a056ce9665ef401782f5ad414b0291c963380a00aa26000a8fe488e6d6e76280"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":6432,"rawSha256":"a056ce9665ef401782f5ad414b0291c963380a00aa26000a8fe488e6d6e76280","revision":"a056ce9665ef401782f5ad414b0291c963380a00aa26000a8fe488e6d6e76280","source":"emlet-v2/session.mjs"}],"version":1,"rootSha256":"2f01d2ea21a2e21beb7c1cd5a176c95b76dfcdbad5bbc71338953b7f8d62a264"}
const digest = async bytes => {
  const value = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(value), byte =>
    byte.toString(16).padStart(2, '0')).join('')
}
async function read() {
  const url = new URL("./protected/facade-session.press", import.meta.url)
  if (globalThis.process?.versions?.node) {
    const host = await import('node:fs/promises')
    return host.readFile(url)
  }
  const response = await fetch(url)
  if (!response.ok) throw Error('Protected engine acquisition failed')
  return new Uint8Array(await response.arrayBuffer())
}
const rom = await openRom({ manifest, read, sha256: digest,
  manifestSha256: "2f01d2ea21a2e21beb7c1cd5a176c95b76dfcdbad5bbc71338953b7f8d62a264" })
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
export const createEmlet = engine.createEmlet
