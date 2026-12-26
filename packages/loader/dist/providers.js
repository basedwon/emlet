// Protected Node engine bootstrap.

const fs = require('node:fs')
const path = require('node:path')
const { openRomSync } = require("./internal/press/node-sync.cjs")
const manifest = {"format":"emlet/press-rom/v1","id":"loader-providers","revision":"b3e9e8ff8efd6d6d8d7225bc4883db9d0bca0ecc8fd6980b6673f303d9474e85","sections":[{"artifact":{"bytes":2294,"id":"engine","sha256":"b2590a732b4c4a216603b63a10e6a8f9e72a68f2f72b3a6511538a017965f426"},"codec":"layered/v2","id":"engine","imports":[],"kind":"code","press":{"format":"emlet/layered-press/v2","name":"loader-providers/engine","version":"b3e9e8ff8efd6d6d8d7225bc4883db9d0bca0ecc8fd6980b6673f303d9474e85/b3e9e8ff8efd6d6d8d7225bc4883db9d0bca0ecc8fd6980b6673f303d9474e85","kind":"engine","role":"code","compression":"gzip","factory":"binary","layers":[{"name":"open","salt":"71c021b1cb2321f41efcfbad8221d18c","pepper":"7bbf1ad832be2bbb29784ab298760309"},{"name":"shell","salt":"f247506cf5ade371bb1a4453cdb781d3","pepper":"71988092280a48458b0d4bc0be2657bf"},{"name":"core","salt":"bd7459d3df19afbdb68fca2b673610ee","pepper":"a881dadebcaadeae3471737d0f575479"}],"pressBytes":2294,"pressSha256":"b2590a732b4c4a216603b63a10e6a8f9e72a68f2f72b3a6511538a017965f426","compressedBytes":1180,"compressedSha256":"f62ee9dc9722d6340fb76f23db4e9d48e43b99ee15e4681588ff1f59564dfde6","rawBytes":2506,"rawSha256":"b3e9e8ff8efd6d6d8d7225bc4883db9d0bca0ecc8fd6980b6673f303d9474e85"},"provenance":"Existing owner bundle; esbuild 0.21.5","rawBytes":2506,"rawSha256":"b3e9e8ff8efd6d6d8d7225bc4883db9d0bca0ecc8fd6980b6673f303d9474e85","revision":"b3e9e8ff8efd6d6d8d7225bc4883db9d0bca0ecc8fd6980b6673f303d9474e85","source":"loader/providers.js"}],"version":1,"rootSha256":"780416566cfaae30d5452c80fdc24a9b98ef23c0599c39e3c0cb8be06cf6d13b"}
const imports = Object.create(null)
for (const name of []) {
  Object.defineProperty(imports, name, { enumerable: true,
    get() { return require(name) } })
}
const rom = openRomSync({ manifest,
  manifestSha256: "780416566cfaae30d5452c80fdc24a9b98ef23c0599c39e3c0cb8be06cf6d13b",
  read: () => fs.readFileSync(path.join(__dirname,
    "./protected/loader-providers.press")) })
module.exports = rom.execute('engine', {
  authorize: section => section.id === 'engine', imports })
rom.dispose()
