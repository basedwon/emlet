// Protected portable engine bootstrap.


import { openRom } from "./internal/press/rom.mjs"
const manifest = {"format":"emlet/press-rom/v1","id":"loader-browser","revision":"63ce0207c1b676a95b39fba863f195081e2d973a3eebfb811bbfa5af7f75fdfd","sections":[{"artifact":{"bytes":8007,"id":"engine","sha256":"2230952b440aede4075c2f0613d587ddce2f0d1bfcfb68f5bbf1c5ab984d98ca"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-browser/engine","version":"63ce0207c1b676a95b39fba863f195081e2d973a3eebfb811bbfa5af7f75fdfd/63ce0207c1b676a95b39fba863f195081e2d973a3eebfb811bbfa5af7f75fdfd","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"f0785b849fa07ced438d7f2c0caa72eb","pepper":"d4a3854822d025c575c08706ca8a07ce"},{"name":"shell","salt":"ce1eb7754c0a9a7841e20e4f09c8199c","pepper":"441dac51a00992d3aee4e53f0938bc4a"},{"name":"core","salt":"06d70b655c608ea0a3ea67bae4c86d56","pepper":"d8d32dbad2d15f9a4fab457b8439748f"}],"pressBytes":8007,"pressSha256":"2230952b440aede4075c2f0613d587ddce2f0d1bfcfb68f5bbf1c5ab984d98ca","compressedBytes":6893,"compressedSha256":"3a2be527430ad39b02b88b9893b1991bf224cfdd220456aa927be820121be5d2","rawBytes":18118,"rawSha256":"63ce0207c1b676a95b39fba863f195081e2d973a3eebfb811bbfa5af7f75fdfd"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":18118,"rawSha256":"63ce0207c1b676a95b39fba863f195081e2d973a3eebfb811bbfa5af7f75fdfd","revision":"63ce0207c1b676a95b39fba863f195081e2d973a3eebfb811bbfa5af7f75fdfd","source":"loader/browser.mjs"}],"version":1,"rootSha256":"76b33c4b350fef3bf6d4042aa066bcea2949771556df990df434039942614acb"}
const digest = async bytes => {
  const value = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(value), byte =>
    byte.toString(16).padStart(2, '0')).join('')
}
async function read() {
  const url = new URL("./protected/loader-browser.press", import.meta.url)
  if (globalThis.process?.versions?.node) {
    const host = await import('node:fs/promises')
    return host.readFile(url)
  }
  const response = await fetch(url)
  if (!response.ok) throw Error('Protected engine acquisition failed')
  return new Uint8Array(await response.arrayBuffer())
}
const rom = await openRom({ manifest, read, sha256: digest,
  manifestSha256: "76b33c4b350fef3bf6d4042aa066bcea2949771556df990df434039942614acb" })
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
export const createLoader = engine.createLoader
export const createRegistry = engine.createRegistry
export const createBrowserCache = engine.createBrowserCache
export const catalog = engine.catalog
export const tongueDetector = engine.tongueDetector
export const tongueLanguages = engine.tongueLanguages
export const capabilityProvider = engine.capabilityProvider
