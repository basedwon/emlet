
const crypto = require('node:crypto')
const zlib = require('node:zlib')

const HEX = /^[0-9a-f]{64}$/i
const ID = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/
const DEFAULT_CACHE_SECTIONS = 4
const MAX_CACHE_SECTIONS = 64

function bytes(input, label) {
  if (input instanceof Uint8Array) return Uint8Array.from(input)
  if (input instanceof ArrayBuffer) return new Uint8Array(input.slice(0))
  throw new TypeError(`Press sync ${label} must be Uint8Array or ArrayBuffer`)
}

function count(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`Press sync ${label} must be a nonnegative integer`)
  }
  return value
}

function checksum(value, label) {
  if (typeof value !== 'string' || !HEX.test(value)) {
    throw new TypeError(`Press sync ${label} must be SHA-256 hex`)
  }
  return value.toLowerCase()
}

function digest(value) {
  return crypto.createHash('sha256').update(value).digest('hex')
}

function identifier(value, label) {
  if (typeof value !== 'string' || !ID.test(value) || value.includes('//') ||
      value.split('/').includes('..')) {
    throw new TypeError(`Press sync ${label} must be a safe ID`)
  }
  return value
}

function cacheLimit(value) {
  if (value === undefined) return DEFAULT_CACHE_SECTIONS
  const limit = count(value, 'cacheSections')
  if (limit > MAX_CACHE_SECTIONS) {
    throw new Error(`Press sync cacheSections must not exceed ${
      MAX_CACHE_SECTIONS}`)
  }
  return limit
}

function base64Bytes(value) {
  if (typeof value !== 'string' || !value.length) {
    throw new Error('Press sync factory must return Base64 text')
  }
  let raw
  try {
    raw = atob(value)
  } catch (error) {
    throw new Error('Press sync factory returned invalid Base64')
  }
  const out = new Uint8Array(raw.length)
  for (let index = 0; index < raw.length; index++) {
    out[index] = raw.charCodeAt(index)
  }
  return out
}

function decryptLayer(options) {
  const { key, nonce, associated, body } = options
  const boundary = body.length - 16
  try {
    const cipher = crypto.createDecipheriv('aes-256-gcm', key, nonce)
    cipher.setAAD(associated)
    cipher.setAuthTag(body.subarray(boundary))
    return Buffer.concat([cipher.update(body.subarray(0, boundary)),
      cipher.final()])
  } catch {
    throw new Error('Press layer authentication failed')
  }
}

function openPressSync(input, descriptor, layered) {
  const outer = bytes(input, 'bytes')
  if (outer.length !== descriptor.pressBytes) {
    throw new Error('Press sync outer byte length mismatch')
  }
  if (digest(outer) !== descriptor.pressSha256) {
    throw new Error('Press sync outer SHA-256 mismatch')
  }
  let compressed
  if (descriptor.format === 'emlet/binary-asset/v1') return outer
  if (descriptor.format === layered?.FORMAT) {
    compressed = layered.driveSync(layered.boot(outer), {
      sha256: bytes => crypto.createHash('sha256').update(bytes).digest(),
      decrypt: decryptLayer,
    })
  } else {
    let factory
    try {
      factory = Reflect.construct(Function, [new TextDecoder().decode(outer)])()
    } catch (error) {
      throw new Error(`Press sync factory decode failed: ${error.message}`)
    }
    compressed = base64Bytes(factory)
  }
  if (compressed.length !== descriptor.compressedBytes) {
    throw new Error('Press sync compressed byte length mismatch')
  }
  if (digest(compressed) !== descriptor.compressedSha256) {
    throw new Error('Press sync compressed SHA-256 mismatch')
  }
  let raw
  try {
    raw = descriptor.compression === 'none' ? compressed :
      bytes(zlib.gunzipSync(compressed, {
        maxOutputLength: descriptor.rawBytes,
      }), 'gunzip result')
  } catch (error) {
    throw new Error(`Press sync decompression failed: ${error.message}`)
  }
  if (raw.length !== descriptor.rawBytes) {
    throw new Error('Press sync raw byte length mismatch')
  }
  if (digest(raw) !== descriptor.rawSha256) {
    throw new Error('Press sync raw SHA-256 mismatch')
  }
  return raw
}

function importsFor(item, value) {
  const imports = value === undefined ? Object.create(null) : value
  if (!imports || typeof imports !== 'object' || Array.isArray(imports)) {
    throw new TypeError('Press sync imports must be an object')
  }
  const names = Object.keys(imports)
  if (Reflect.ownKeys(imports).length !== names.length ||
      names.some(name => !item.imports.includes(name))) {
    throw new Error('Press sync imports contain an unknown dependency')
  }
  const allowed = Object.create(null)
  for (const name of item.imports) {
    if (!Object.hasOwn(imports, name)) {
      throw new Error(`Press sync unknown dependency: ${name}`)
    }
    const property = Object.getOwnPropertyDescriptor(imports, name)
    if (Object.hasOwn(property, 'value')) {
      Object.defineProperty(allowed, name, { value: property.value,
        enumerable: true })
    } else if (typeof property.get === 'function') {
      // Keep optional native imports unloaded until actually requested.
      Object.defineProperty(allowed, name, { enumerable: true,
        get: () => property.get.call(imports) })
    } else throw new TypeError('Press sync import requires value or getter')
  }
  return Object.freeze(allowed)
}

function openRomWithCore(core, options = {}) {
  if (!options || typeof options !== 'object') {
    throw new TypeError('Press sync options must be an object')
  }
  if (typeof options.read !== 'function') {
    throw new TypeError('Press sync requires a synchronous read host function')
  }
  const manifest = core.validateManifest(options.manifest)
  const limits = core.validateRomLimits(manifest, options.limits)
  const expected = checksum(options.manifestSha256, 'caller manifest pin')
  const { rootSha256, ...unsigned } = manifest
  const actual = digest(Buffer.from(core.canonical(unsigned)))
  if (actual !== manifest.rootSha256 || actual !== expected) {
    throw new Error('Press sync manifest trust/hash mismatch')
  }
  const sections = new Map(manifest.sections.map(item => [item.id, item]))
  const cache = new Map()
  const maxCache = cacheLimit(options.cacheSections)
  let disposed = false

  function assertOpen() {
    if (disposed) throw new Error('Press sync ROM is disposed')
  }

  function cached(id) {
    const value = cache.get(id)
    if (!value) return undefined
    cache.delete(id)
    cache.set(id, value)
    return value
  }

  function remember(id, value) {
    if (!maxCache) return
    cache.delete(id)
    cache.set(id, value)
    while (cache.size > maxCache) cache.delete(cache.keys().next().value)
  }

  function read(id) {
    assertOpen()
    const item = sections.get(identifier(id, 'read section ID'))
    if (!item) throw new Error('Press sync ROM section is unknown')
    const present = cached(item.id)
    if (present) return Uint8Array.from(present)
    const input = options.read(Object.freeze({ ...item.artifact }))
    if (input && typeof input.then === 'function') {
      throw new TypeError('Press sync read host must not return a Promise')
    }
    const raw = openPressSync(input, item.press, core.layered)
    assertOpen()
    if (raw.length > limits.maxSectionBytes ||
        item.kind === 'code' && raw.length > limits.maxCodeBytes) {
      throw new Error(`Press sync section exceeds byte limit: ${item.id}`)
    }
    const stable = Uint8Array.from(raw)
    remember(item.id, stable)
    return Uint8Array.from(stable)
  }

  function execute(id, executeOptions = {}) {
    assertOpen()
    if (!executeOptions || typeof executeOptions !== 'object') {
      throw new TypeError('Press sync execute options must be an object')
    }
    const item = sections.get(identifier(id, 'execute section ID'))
    if (!item || item.kind !== 'code') {
      throw new Error('Press sync code section unknown')
    }
    if (typeof executeOptions.authorize !== 'function') {
      throw new Error('Press sync executable section is not authorized')
    }
    const authorized = executeOptions.authorize(Object.freeze({ ...item }),
      manifest)
    if (authorized && typeof authorized.then === 'function') {
      throw new TypeError('Press sync authorize must not return a Promise')
    }
    assertOpen()
    if (authorized !== true) {
      throw new Error('Press sync executable section is not authorized')
    }
    const imports = importsFor(item, executeOptions.imports)
    const source = new TextDecoder('utf-8', { fatal: true }).decode(read(id))
    assertOpen()
    const module = executeOptions.module ?? { exports: {} }
    if (!module || typeof module !== 'object' ||
        !Object.hasOwn(module, 'exports')) {
      throw new TypeError('Press sync CJS module host requires exports')
    }
    const require = name => {
      if (!item.imports.includes(name) || !Object.hasOwn(imports, name)) {
        throw new Error(`Press sync unknown dependency: ${name}`)
      }
      return imports[name]
    }
    try {
      Reflect.construct(Function, ['module', 'exports', 'require', source])(
        module,
        module.exports,
        require,
      )
    } catch (error) {
      throw new Error(
        `Press sync CJS factory execution failed: ${error.message}`,
      )
    }
    return module.exports
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cache.clear()
  }

  return Object.freeze({ dispose, execute, manifest, read })
}

function createSyncRomOpener(core) {
  if (typeof core?.canonical !== 'function' ||
      typeof core.validateManifest !== 'function' ||
      typeof core.validateRomLimits !== 'function') {
    throw new Error('Press sync bootstrap found an incompatible ROM core')
  }
  return options => openRomWithCore(core, options)
}

module.exports = { createSyncRomOpener }
