// Protected Node engine bootstrap.

const fs = require('node:fs')
const path = require('node:path')
const { openRomSync } = require("./internal/press/node-sync.cjs")
const manifest = {"format":"emlet/press-rom/v1","id":"loader-node","revision":"92cb2826f498ecd68712b54eb1ef53acae1a6d54b0283bbff75fb54951155810","sections":[{"artifact":{"bytes":8032,"id":"engine","sha256":"caf0eb8ce03249450c6eacdfcc5fd8f95afec18e932403279414e1f791c520c9"},"codec":"layered/v2","id":"engine","imports":["crypto","fs","http","https","node:os","path","url"],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-node/engine","version":"92cb2826f498ecd68712b54eb1ef53acae1a6d54b0283bbff75fb54951155810/92cb2826f498ecd68712b54eb1ef53acae1a6d54b0283bbff75fb54951155810","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"1ca572c73a446b4d7461cfb1a5f71668","pepper":"70f036ae341745bfa299140b42a0460a"},{"name":"shell","salt":"23587c12d0bf886222c2a57b4b4de587","pepper":"f041ff95e753cd068eb90df205621b1c"},{"name":"core","salt":"f885f42de903f8f8b8706f2136cf0ed2","pepper":"ecc23497dd2f8bea0dc949c2f10756fd"}],"pressBytes":8032,"pressSha256":"caf0eb8ce03249450c6eacdfcc5fd8f95afec18e932403279414e1f791c520c9","compressedBytes":6918,"compressedSha256":"ac4b749b07d3813c1d827ca934044f4dd0809bbccc9365e1eff089916568c1ae","rawBytes":18339,"rawSha256":"92cb2826f498ecd68712b54eb1ef53acae1a6d54b0283bbff75fb54951155810"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":18339,"rawSha256":"92cb2826f498ecd68712b54eb1ef53acae1a6d54b0283bbff75fb54951155810","revision":"92cb2826f498ecd68712b54eb1ef53acae1a6d54b0283bbff75fb54951155810","source":"loader/node.js"}],"version":1,"rootSha256":"0234b38629a7c3bcdc6c0b808332db52526c0e35de27608f02f60c3437a0c81b"}
const imports = Object.create(null)
for (const name of ["crypto","fs","http","https","node:os","path","url"]) {
  Object.defineProperty(imports, name, { enumerable: true,
    get() { return require(name) } })
}
const rom = openRomSync({ manifest,
  manifestSha256: "0234b38629a7c3bcdc6c0b808332db52526c0e35de27608f02f60c3437a0c81b",
  read: () => fs.readFileSync(path.join(__dirname,
    "./protected/loader-node.press")) })
module.exports = rom.execute('engine', {
  authorize: section => section.id === 'engine', imports })
rom.dispose()
