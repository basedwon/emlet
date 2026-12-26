// Protected Node engine bootstrap.

const fs = require('node:fs')
const path = require('node:path')
const { openRomSync } = require("./internal/press/node-sync.cjs")
const manifest = {"format":"emlet/press-rom/v1","id":"loader-family","revision":"d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e","sections":[{"artifact":{"bytes":5361,"id":"engine","sha256":"dc3e5c273464420093c560576a7ca8e7dcc584f9e70ffbfa3ce4966194a879fb"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-family/engine","version":"d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e/d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"1774268a3ad424cf3cc523e8798a9863","pepper":"7dc2b5f18774956a21182a8fc6742459"},{"name":"shell","salt":"ea9b969e151fd3e500a436329020f455","pepper":"b9ce83b0b29a1cb6323f86c1ddfa7930"},{"name":"core","salt":"ec0f1ab893ef1e5bdf48d373a9b5b3a8","pepper":"c8a7c95bfc570b25cd0c1627a9dedac3"}],"pressBytes":5361,"pressSha256":"dc3e5c273464420093c560576a7ca8e7dcc584f9e70ffbfa3ce4966194a879fb","compressedBytes":4247,"compressedSha256":"41c2636206dbcc90d6f3f11313f7bf793f6cbf74049ee29d7c5014be381569b1","rawBytes":12731,"rawSha256":"d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":12731,"rawSha256":"d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e","revision":"d5d0fcd62966c165c84f17e03c2575a7e093a66928a4a363b57ef1d463916d1e","source":"loader/family.js"}],"version":1,"rootSha256":"97743df5938db680daa4d9d04f51510760b8710305b77738545b953ab4cbc31d"}
const imports = Object.create(null)
for (const name of []) {
  Object.defineProperty(imports, name, { enumerable: true,
    get() { return require(name) } })
}
const rom = openRomSync({ manifest,
  manifestSha256: "97743df5938db680daa4d9d04f51510760b8710305b77738545b953ab4cbc31d",
  read: () => fs.readFileSync(path.join(__dirname,
    "./protected/loader-family.press")) })
module.exports = rom.execute('engine', {
  authorize: section => section.id === 'engine', imports })
rom.dispose()
