// Protected Node engine bootstrap.

const fs = require('node:fs')
const path = require('node:path')
const { openRomSync } = require("./internal/press/node-sync.cjs")
const manifest = {"format":"emlet/press-rom/v1","id":"loader-packs","revision":"6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a","sections":[{"artifact":{"bytes":4516,"id":"engine","sha256":"c501149bf05056ab6af18984539c5fcd0d28fcca0179834235035d45487436f8"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-packs/engine","version":"6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a/6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"3a152fbd9e2d2e334cc2cf63671f16a4","pepper":"2e2711392adfcc4b6150e83313e42fd1"},{"name":"shell","salt":"5c6fbbc14d7949d07dcc6d77db4dfc9b","pepper":"91e96abed3487c31c83424696c678c80"},{"name":"core","salt":"d6831f37369755d5416c263292b8e78f","pepper":"153586c3bc4aee1ad5202863aa0dddb0"}],"pressBytes":4516,"pressSha256":"c501149bf05056ab6af18984539c5fcd0d28fcca0179834235035d45487436f8","compressedBytes":3402,"compressedSha256":"a2757b71374c5a397e3557157dfd4341706432a9e6b16dd2b37d2444d843bf3e","rawBytes":10264,"rawSha256":"6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":10264,"rawSha256":"6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a","revision":"6f03800c5c511024613ad9231871d6cd39b3a78126c189f26b35869e6b1bb09a","source":"loader/packs.js"}],"version":1,"rootSha256":"c314806049033095b8368934bbf2175dade5ada484f3798fde29384771967c79"}
const imports = Object.create(null)
for (const name of []) {
  Object.defineProperty(imports, name, { enumerable: true,
    get() { return require(name) } })
}
const rom = openRomSync({ manifest,
  manifestSha256: "c314806049033095b8368934bbf2175dade5ada484f3798fde29384771967c79",
  read: () => fs.readFileSync(path.join(__dirname,
    "./protected/loader-packs.press")) })
module.exports = rom.execute('engine', {
  authorize: section => section.id === 'engine', imports })
rom.dispose()
