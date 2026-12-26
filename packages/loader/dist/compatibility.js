// Protected Node engine bootstrap.

const fs = require('node:fs')
const path = require('node:path')
const { openRomSync } = require("./internal/press/node-sync.cjs")
const manifest = {"format":"emlet/press-rom/v1","id":"loader-compatibility","revision":"e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25","sections":[{"artifact":{"bytes":2828,"id":"engine","sha256":"b4d2182d6d47f4090282b603189b9122e57bd0d3d82f9a1d2265422f533c6591"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-compatibility/engine","version":"e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25/e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"6baa0fab3405ce3a90f9a943e8b3e5f8","pepper":"3513235f47930876ef96ccbf2afd05fc"},{"name":"shell","salt":"b75e74145504ff0e620d2e2da5ce9b52","pepper":"949626bc7198011ad42e950c43d9a20e"},{"name":"core","salt":"51361659b84a9b62779e692ed92cc154","pepper":"3b34043f8d5551d08a0795affd401003"}],"pressBytes":2828,"pressSha256":"b4d2182d6d47f4090282b603189b9122e57bd0d3d82f9a1d2265422f533c6591","compressedBytes":1714,"compressedSha256":"898d5f66ae0fed6710942dac870fdd2e5b7681cff47ecb91d8da8aaf5f23cae5","rawBytes":3585,"rawSha256":"e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":3585,"rawSha256":"e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25","revision":"e01788ae503da4a1352eb69df17363eac171442d95faa9ec189d00abc6fc9e25","source":"loader/compatibility.js"}],"version":1,"rootSha256":"326fc6f6df577f65fa24af3735bcf4b0b775d045c3b47bf92f282bdbde9b4d12"}
const imports = Object.create(null)
for (const name of []) {
  Object.defineProperty(imports, name, { enumerable: true,
    get() { return require(name) } })
}
const rom = openRomSync({ manifest,
  manifestSha256: "326fc6f6df577f65fa24af3735bcf4b0b775d045c3b47bf92f282bdbde9b4d12",
  read: () => fs.readFileSync(path.join(__dirname,
    "./protected/loader-compatibility.press")) })
module.exports = rom.execute('engine', {
  authorize: section => section.id === 'engine', imports })
rom.dispose()
