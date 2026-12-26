// Protected portable engine bootstrap.


import { openRom } from "./internal/press/rom.mjs"
const manifest = {"format":"emlet/press-rom/v1","id":"loader-packs-portable","revision":"6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a","sections":[{"artifact":{"bytes":4516,"id":"engine","sha256":"947a4f428c4b4cc85ccfd3b8c6495653ec019b21883a408531f08daefeff775e"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-packs-portable/engine","version":"6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a/6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"d091210e7f9c28bd4e6e542c9b9096b7","pepper":"56e52f46951a444771444c22fd3ef4ad"},{"name":"shell","salt":"0b46f62024c98258b266d7140d17d024","pepper":"8411233146bf232f3dcb59a0d84c300e"},{"name":"core","salt":"6408d6c792d9fec08158cf1a5dc6e78d","pepper":"dd60df016ba47bc0136d338233086d03"}],"pressBytes":4516,"pressSha256":"947a4f428c4b4cc85ccfd3b8c6495653ec019b21883a408531f08daefeff775e","compressedBytes":3402,"compressedSha256":"a2757b71374c5a397e3557157dfd4341706432a9e6b16dd2b37d2444d843bf3e","rawBytes":10264,"rawSha256":"6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":10264,"rawSha256":"6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a","revision":"6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a","source":"loader/packs.js"}],"version":1,"rootSha256":"64381b391a9c6b10cfef40a9b3d2bc6ab53e83e4ab1351b4e3d8b21942bd4f92"}
const digest = async bytes => {
  const value = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(value), byte =>
    byte.toString(16).padStart(2, '0')).join('')
}
async function read() {
  const url = new URL("./protected/loader-packs-portable.press", import.meta.url)
  if (globalThis.process?.versions?.node) {
    const host = await import('node:fs/promises')
    return host.readFile(url)
  }
  const response = await fetch(url)
  if (!response.ok) throw Error('Protected engine acquisition failed')
  return new Uint8Array(await response.arrayBuffer())
}
const rom = await openRom({ manifest, read, sha256: digest,
  manifestSha256: "64381b391a9c6b10cfef40a9b3d2bc6ab53e83e4ab1351b4e3d8b21942bd4f92" })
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
export const canonical = engine.canonical
export const snapshotPack = engine.snapshotPack
export const sealPack = engine.sealPack
export const verifyPack = engine.verifyPack
export const packIdentity = engine.packIdentity
