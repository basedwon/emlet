// Protected portable engine bootstrap.


import { openRom } from "./internal/press/rom.mjs"
const manifest = {"format":"emlet/press-rom/v1","id":"loader-core","revision":"fc5f9e5b0ab0b1598f9178230c1a927fdff33302254218dbbd4e4b1782f05139","sections":[{"artifact":{"bytes":5395,"id":"engine","sha256":"2cfe6233d0bcfc517964d5920999d6cab850f31fd2a402027699938d6ece116d"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-core/engine","version":"fc5f9e5b0ab0b1598f9178230c1a927fdff33302254218dbbd4e4b1782f05139/fc5f9e5b0ab0b1598f9178230c1a927fdff33302254218dbbd4e4b1782f05139","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"91951e5e774383d600f4ff179a72c29f","pepper":"3f73838ce9eee483cb591ac0f9fd728f"},{"name":"shell","salt":"2ccf4c8f39464a48e91a6df039739892","pepper":"2a1320801a4f172742ac7fb33fc854fd"},{"name":"core","salt":"0a536161d4bde9a3081d3cb9b6d45685","pepper":"7cce51b37d8b09e7f9a9048dd4dc129f"}],"pressBytes":5395,"pressSha256":"2cfe6233d0bcfc517964d5920999d6cab850f31fd2a402027699938d6ece116d","compressedBytes":4281,"compressedSha256":"2ce9998ce619fc6cc5d48403f5ba4e70b1a1b81328bee7d6c874a54621017f15","rawBytes":11245,"rawSha256":"fc5f9e5b0ab0b1598f9178230c1a927fdff33302254218dbbd4e4b1782f05139"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":11245,"rawSha256":"fc5f9e5b0ab0b1598f9178230c1a927fdff33302254218dbbd4e4b1782f05139","revision":"fc5f9e5b0ab0b1598f9178230c1a927fdff33302254218dbbd4e4b1782f05139","source":"loader/core.js"}],"version":1,"rootSha256":"33a5ba83bcd6b25925f616177e919b9e47647418da29c07c26b7c94b27052f3e"}
const digest = async bytes => {
  const value = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(value), byte =>
    byte.toString(16).padStart(2, '0')).join('')
}
async function read() {
  const url = new URL("./protected/loader-core.press", import.meta.url)
  if (globalThis.process?.versions?.node) {
    const host = await import('node:fs/promises')
    return host.readFile(url)
  }
  const response = await fetch(url)
  if (!response.ok) throw Error('Protected engine acquisition failed')
  return new Uint8Array(await response.arrayBuffer())
}
const rom = await openRom({ manifest, read, sha256: digest,
  manifestSha256: "33a5ba83bcd6b25925f616177e919b9e47647418da29c07c26b7c94b27052f3e" })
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
export default engine
