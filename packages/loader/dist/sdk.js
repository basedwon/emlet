// Protected Node engine bootstrap.

const fs = require('node:fs')
const path = require('node:path')
const { openRomSync } = require("./internal/press/node-sync.cjs")
const manifest = {"format":"emlet/press-rom/v1","id":"loader-sdk","revision":"ea84c59d8d691068daab2154bfc479b9ba7c3add18810b16762a31ce40e7df6d","sections":[{"artifact":{"bytes":1262,"id":"engine","sha256":"41ad78ecf4f2de590b49e1659f9000022340daf572cda3d884b2511d7191ac50"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-sdk/engine","version":"ea84c59d8d691068daab2154bfc479b9ba7c3add18810b16762a31ce40e7df6d/ea84c59d8d691068daab2154bfc479b9ba7c3add18810b16762a31ce40e7df6d","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"2493762fd15d5c2c657fdef333ccf989","pepper":"a0553afdae5bde8f130e3d7fa9176bc8"},{"name":"shell","salt":"b7d25678be5380de770113212b56ac32","pepper":"71d3349135348fb4ff428c051e68a37e"},{"name":"core","salt":"c65bab1df3c1a160bf160666a11ab7f6","pepper":"942e486a714ee0d7f589c9f7f82178f2"}],"pressBytes":1262,"pressSha256":"41ad78ecf4f2de590b49e1659f9000022340daf572cda3d884b2511d7191ac50","compressedBytes":148,"compressedSha256":"54a650d261ef7fa1d1f391894b973a93a8a3030b7668c13df581b91febeb4bde","rawBytes":158,"rawSha256":"ea84c59d8d691068daab2154bfc479b9ba7c3add18810b16762a31ce40e7df6d"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":158,"rawSha256":"ea84c59d8d691068daab2154bfc479b9ba7c3add18810b16762a31ce40e7df6d","revision":"ea84c59d8d691068daab2154bfc479b9ba7c3add18810b16762a31ce40e7df6d","source":"loader/sdk.js"}],"version":1,"rootSha256":"f0cd83bd9910ecef3deecacbb84bca4c8f34733fcbc51d6011ed5e2416004409"}
const imports = Object.create(null)
for (const name of []) {
  Object.defineProperty(imports, name, { enumerable: true,
    get() { return require(name) } })
}
const rom = openRomSync({ manifest,
  manifestSha256: "f0cd83bd9910ecef3deecacbb84bca4c8f34733fcbc51d6011ed5e2416004409",
  read: () => fs.readFileSync(path.join(__dirname,
    "./protected/loader-sdk.press")) })
module.exports = rom.execute('engine', {
  authorize: section => section.id === 'engine', imports })
rom.dispose()
