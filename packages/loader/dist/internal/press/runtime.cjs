
const { webcrypto } = require('node:crypto')

async function openPress(bytes, descriptor, options) {
  const runtime = await import('./runtime.mjs')
  return runtime.openPress(bytes, descriptor, { subtle: webcrypto.subtle,
    ...options })
}

async function openRom(options) {
  const runtime = await import('./rom.mjs')
  return runtime.openRom({ subtle: webcrypto.subtle, ...options })
}

module.exports = {
  openPress,
  openRom,
}
