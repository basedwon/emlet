// Protected portable engine bootstrap.

import * as dependency0 from "@emlet/text"
import { openRom } from "./internal/press/rom.mjs"
const manifest = {"format":"emlet/press-rom/v1","id":"loader-browser-models","revision":"a374006299d3e489edacb694653b0ea5ac305580b5b2f4386ba098de9b93f9de","sections":[{"artifact":{"bytes":3790,"id":"engine","sha256":"2ca68ff4addf8bf0675978f175e22b0821bb9f116a1373e828081f3073c939e6"},"codec":"layered/v2","id":"engine","imports":["@emlet/text"],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-browser-models/engine","version":"a374006299d3e489edacb694653b0ea5ac305580b5b2f4386ba098de9b93f9de/a374006299d3e489edacb694653b0ea5ac305580b5b2f4386ba098de9b93f9de","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"f4a4b1309db61966ac65ef11b3b2d92f","pepper":"80a101738a7afdf1f165d0bf71733d45"},{"name":"shell","salt":"e0d3a0f99c0d16ff7e8f39f666981459","pepper":"ffba0aa85db73089e95b8da039442eb6"},{"name":"core","salt":"7533719345eb6bc6453e3259fab43696","pepper":"6f02f2de29128fc21a7a31646fb5222e"}],"pressBytes":3790,"pressSha256":"2ca68ff4addf8bf0675978f175e22b0821bb9f116a1373e828081f3073c939e6","compressedBytes":2676,"compressedSha256":"3dec62756f683c8f157dcec4cd3564574d882dbda3b6c86d18406701dabebfa5","rawBytes":5723,"rawSha256":"a374006299d3e489edacb694653b0ea5ac305580b5b2f4386ba098de9b93f9de"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":5723,"rawSha256":"a374006299d3e489edacb694653b0ea5ac305580b5b2f4386ba098de9b93f9de","revision":"a374006299d3e489edacb694653b0ea5ac305580b5b2f4386ba098de9b93f9de","source":"loader/browser-models.mjs"}],"version":1,"rootSha256":"f31ef861ab9154a18a992cc69f28f4e4b07cb89e755d60dcfd094ff7fa660779"}
const digest = async bytes => {
  const value = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(value), byte =>
    byte.toString(16).padStart(2, '0')).join('')
}
async function read() {
  const url = new URL("./protected/loader-browser-models.press", import.meta.url)
  if (globalThis.process?.versions?.node) {
    const host = await import('node:fs/promises')
    return host.readFile(url)
  }
  const response = await fetch(url)
  if (!response.ok) throw Error('Protected engine acquisition failed')
  return new Uint8Array(await response.arrayBuffer())
}
const rom = await openRom({ manifest, read, sha256: digest,
  manifestSha256: "f31ef861ab9154a18a992cc69f28f4e4b07cb89e755d60dcfd094ff7fa660779" })
const module = {
  exports: {},
  url: import.meta.url,
  import(specifier) {
    return import(new URL(specifier, import.meta.url).href)
  },
}
const engine = await rom.execute('engine', {
  authorize: section => section.id === 'engine',
  imports: {"@emlet/text": dependency0}, module })
await rom.dispose()
export const createBrowserModelProviders = engine.createBrowserModelProviders
