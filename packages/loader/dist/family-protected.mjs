// Protected portable engine bootstrap.


import { openRom } from "./internal/press/rom.mjs"
const manifest = {"format":"emlet/press-rom/v1","id":"loader-family-portable","revision":"d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e","sections":[{"artifact":{"bytes":5361,"id":"engine","sha256":"aaf1aad54287815d9a63da5f2bd4760a9f57e86c608fb61c191382afe55d8cfc"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-family-portable/engine","version":"d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e/d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"ea4378e04d5f903a290c08cbac642311","pepper":"f8fb47b10e24a5d4beeff5d9a4023241"},{"name":"shell","salt":"bffd460343cd55c4067175d7805f596e","pepper":"851976265d0d81d8b1628d3741703745"},{"name":"core","salt":"12f4066287c7305fc1b98cd0bfa66bc7","pepper":"43c2cf046b042b545ac4dd47f662b9f8"}],"pressBytes":5361,"pressSha256":"aaf1aad54287815d9a63da5f2bd4760a9f57e86c608fb61c191382afe55d8cfc","compressedBytes":4247,"compressedSha256":"41c2636206dbcc90d6f3f11313f7bf793f6cbf74049ee29d7c5014be381569b1","rawBytes":12731,"rawSha256":"d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":12731,"rawSha256":"d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e","revision":"d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e","source":"loader/family.js"}],"version":1,"rootSha256":"904965b4551801db53c37ff2f6a24e3d9d5359e9c50e18f9790a96adcbc47d11"}
const digest = async bytes => {
  const value = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(value), byte =>
    byte.toString(16).padStart(2, '0')).join('')
}
async function read() {
  const url = new URL("./protected/loader-family-portable.press", import.meta.url)
  if (globalThis.process?.versions?.node) {
    const host = await import('node:fs/promises')
    return host.readFile(url)
  }
  const response = await fetch(url)
  if (!response.ok) throw Error('Protected engine acquisition failed')
  return new Uint8Array(await response.arrayBuffer())
}
const rom = await openRom({ manifest, read, sha256: digest,
  manifestSha256: "904965b4551801db53c37ff2f6a24e3d9d5359e9c50e18f9790a96adcbc47d11" })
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
export const createFamilyProvider = engine.createFamilyProvider
export const createPackProvider = engine.createPackProvider
