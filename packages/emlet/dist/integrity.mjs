// Protected portable engine bootstrap.


import { openRom } from "./internal/press/rom.mjs"
const manifest = {"format":"emlet/press-rom/v1","id":"facade-integrity","revision":"44fca670b808bf84ded33b49bc0d9195225bfcdb2c8123fc7bb243cbb5165eae","sections":[{"artifact":{"bytes":1645,"id":"engine","sha256":"2635a77fb6f36bfd82215f2987d2f55c6ede4d7b052bda5c1cfb949a73a3e998"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"facade-integrity/engine","version":"44fca670b808bf84ded33b49bc0d9195225bfcdb2c8123fc7bb243cbb5165eae/44fca670b808bf84ded33b49bc0d9195225bfcdb2c8123fc7bb243cbb5165eae","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"a10bee76d22330e0049e4cc2cfb2664e","pepper":"a0fcc151e97a002681e3f4372330a237"},{"name":"shell","salt":"1a5fbc5a956fded9de5086865f2970d8","pepper":"65188206b9277771b4bcd028fc9855fa"},{"name":"core","salt":"2e99fee2d0c4901026bb4912cca7122c","pepper":"82cb6897edddf7fc7ee987fe1e77834c"}],"pressBytes":1645,"pressSha256":"2635a77fb6f36bfd82215f2987d2f55c6ede4d7b052bda5c1cfb949a73a3e998","compressedBytes":531,"compressedSha256":"379a58e4bbd38ad0f238e19f14cab32156b96709cbe2c2921245936ff7a7856a","rawBytes":839,"rawSha256":"44fca670b808bf84ded33b49bc0d9195225bfcdb2c8123fc7bb243cbb5165eae"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":839,"rawSha256":"44fca670b808bf84ded33b49bc0d9195225bfcdb2c8123fc7bb243cbb5165eae","revision":"44fca670b808bf84ded33b49bc0d9195225bfcdb2c8123fc7bb243cbb5165eae","source":"emlet-v2/integrity.mjs"}],"version":1,"rootSha256":"e666dc8d57c4c37aa22c2ccd3cf2372e17f5821a2374810f519f8164a4a0a2ad"}
const digest = async bytes => {
  const value = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(value), byte =>
    byte.toString(16).padStart(2, '0')).join('')
}
async function read() {
  const url = new URL("./protected/facade-integrity.press", import.meta.url)
  if (globalThis.process?.versions?.node) {
    const host = await import('node:fs/promises')
    return host.readFile(url)
  }
  const response = await fetch(url)
  if (!response.ok) throw Error('Protected engine acquisition failed')
  return new Uint8Array(await response.arrayBuffer())
}
const rom = await openRom({ manifest, read, sha256: digest,
  manifestSha256: "e666dc8d57c4c37aa22c2ccd3cf2372e17f5821a2374810f519f8164a4a0a2ad" })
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
export const browserDigest = engine.browserDigest
export const verified = engine.verified
