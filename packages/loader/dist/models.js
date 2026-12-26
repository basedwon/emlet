// Protected Node engine bootstrap.

const fs = require('node:fs')
const path = require('node:path')
const { openRomSync } = require("./internal/press/node-sync.cjs")
const manifest = {"format":"emlet/press-rom/v1","id":"loader-models","revision":"65ee1d7909bd520ef3f28ae263483974169a66cd511a620911a26a9757b82b0f","sections":[{"artifact":{"bytes":3857,"id":"engine","sha256":"d5f2f0ea9a9e7009f4cc90ace0418336f83d85e2a24fc0da6e2370f913d3b73e"},"codec":"layered/v2","id":"engine","imports":["crypto","forge-config","fs","os","path","url"],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-models/engine","version":"65ee1d7909bd520ef3f28ae263483974169a66cd511a620911a26a9757b82b0f/65ee1d7909bd520ef3f28ae263483974169a66cd511a620911a26a9757b82b0f","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"f3a9ccfd3c9f9909fe75f5b2f629ea2b","pepper":"3ebdd79261687c89d53b48ab45cd80ed"},{"name":"shell","salt":"026e2a5f5d0a528088ca80152bdd3911","pepper":"5aa5d51909d9901808190396108d5035"},{"name":"core","salt":"fc70cb4c21a341bb928a0917d33228d1","pepper":"4667c347c99c442f4f6f330cfafbd6ec"}],"pressBytes":3857,"pressSha256":"d5f2f0ea9a9e7009f4cc90ace0418336f83d85e2a24fc0da6e2370f913d3b73e","compressedBytes":2743,"compressedSha256":"a4bad776a7bcc3c56a60627322ddea1ea4ace0e0bc9e4069fbe57e45fde1f981","rawBytes":5859,"rawSha256":"65ee1d7909bd520ef3f28ae263483974169a66cd511a620911a26a9757b82b0f"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":5859,"rawSha256":"65ee1d7909bd520ef3f28ae263483974169a66cd511a620911a26a9757b82b0f","revision":"65ee1d7909bd520ef3f28ae263483974169a66cd511a620911a26a9757b82b0f","source":"loader/models.js"}],"version":1,"rootSha256":"5392a9223f7191f5cfcb347564813d6111c3257d9e453a6a73d85dc93b673742"}
const imports = Object.create(null)
for (const name of ["crypto","forge-config","fs","os","path","url"]) {
  Object.defineProperty(imports, name, { enumerable: true,
    get() { return require(name) } })
}
const rom = openRomSync({ manifest,
  manifestSha256: "5392a9223f7191f5cfcb347564813d6111c3257d9e453a6a73d85dc93b673742",
  read: () => fs.readFileSync(path.join(__dirname,
    "./protected/loader-models.press")) })
module.exports = rom.execute('engine', {
  authorize: section => section.id === 'engine', imports })
rom.dispose()
