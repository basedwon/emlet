// Bundle this Node adapter as CJS to avoid a runtime require(esm) dependency.

import { canonical, layered, validateManifest, validateRomLimits }
  from './rom.mjs'
import sync from './sync-core.cjs'
export { openBinaryRomSync } from '../binary-rom.mjs'

export const openRomSync = sync.createSyncRomOpener({ canonical, layered,
  validateManifest, validateRomLimits })
