
const { createSyncRomOpener } = require('./sync-core.cjs')

function openRomSync(options) {
  const major = Number(process.versions.node.split('.')[0])
  if (major < 22 || process.features?.require_module !== true) {
    throw new Error(
      'Press sync bootstrap requires Node.js 22+ with require(esm) enabled',
    )
  }
  return createSyncRomOpener(require('./rom.mjs'))(options)
}

module.exports = { openRomSync }
