// Protected portable engine bootstrap.


import { openRom } from "./internal/press/rom.mjs"
const manifest = {"format":"emlet/press-rom/v1","id":"loader-compatibility-portable","revision":"e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25","sections":[{"artifact":{"bytes":2828,"id":"engine","sha256":"2097e778999b7bd0114a3a3687bdaa2b45544df7175732ebceb46c12f3b663c4"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-compatibility-portable/engine","version":"e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25/e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"aa5bc84c5ab380f477884dabdcb15ed1","pepper":"570ff562e749ab0b693dd92854a5c617"},{"name":"shell","salt":"15ff2cbb91ec15ece366788426d70301","pepper":"b197634c47868457811fbec919f776f5"},{"name":"core","salt":"b0cb52228181377cd41fd96f4690c013","pepper":"cc72cb8a748d39b2ca98fcd9040dd585"}],"pressBytes":2828,"pressSha256":"2097e778999b7bd0114a3a3687bdaa2b45544df7175732ebceb46c12f3b663c4","compressedBytes":1714,"compressedSha256":"898d5f66ae0fed6710942dac870fdd2e5b7681cff47ecb91d8da8aaf5f23cae5","rawBytes":3585,"rawSha256":"e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":3585,"rawSha256":"e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25","revision":"e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25","source":"loader/compatibility.js"}],"version":1,"rootSha256":"16fda5e6bed39e3314c9d4b0e51c68e6d8a0c7218d16c0aa01ea636cf6057b49"}
const digest = async bytes => {
  const value = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(value), byte =>
    byte.toString(16).padStart(2, '0')).join('')
}
async function read() {
  const url = new URL("./protected/loader-compatibility-portable.press", import.meta.url)
  if (globalThis.process?.versions?.node) {
    const host = await import('node:fs/promises')
    return host.readFile(url)
  }
  const response = await fetch(url)
  if (!response.ok) throw Error('Protected engine acquisition failed')
  return new Uint8Array(await response.arrayBuffer())
}
const rom = await openRom({ manifest, read, sha256: digest,
  manifestSha256: "16fda5e6bed39e3314c9d4b0e51c68e6d8a0c7218d16c0aa01ea636cf6057b49" })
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
export const CompatibilityError = engine.CompatibilityError
export const assertImageStudent = engine.assertImageStudent
export const assertTextQuery = engine.assertTextQuery
export const compareTextQueryToImageStudent = engine.compareTextQueryToImageStudent
export const grant = engine.grant
