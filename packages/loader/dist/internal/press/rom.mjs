
import { openPress } from './runtime.mjs'
import * as layered from './layered.mjs'

const FORMAT = 'emlet/press-rom/v1'
const VERSION = 1
const HEX = /^[0-9a-f]{64}$/i
const ID = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/
const IMPORT = /^[@A-Za-z0-9][A-Za-z0-9._/@:-]*$/
const KINDS = new Set(['data', 'records', 'index', 'code', 'model'])
const ROOT_KEYS = new Set([
  'format', 'id', 'revision', 'rootSha256', 'sections', 'version',
])
const SECTION_KEYS = new Set([
  'artifact', 'codec', 'id', 'imports', 'kind', 'press', 'provenance',
  'rawBytes', 'rawSha256', 'revision', 'source',
])
const ARTIFACT_KEYS = new Set(['bytes', 'id', 'sha256'])
const PRESS_KEYS = new Set([
  'compressedBytes', 'compressedSha256', 'compression', 'factory', 'format',
  'kind', 'layers', 'name', 'pressBytes', 'pressSha256', 'rawBytes',
  'rawSha256', 'role', 'version',
])
const LIMIT_KEYS = new Set([
  'maxArtifactBytes', 'maxCodeBytes', 'maxImports', 'maxSectionBytes',
  'maxSections',
])
const DEFAULT_LIMITS = Object.freeze({
  maxArtifactBytes: 64 * 1024 * 1024,
  maxCodeBytes: 2 * 1024 * 1024,
  maxImports: 64,
  maxSectionBytes: 64 * 1024 * 1024,
  maxSections: 10000,
})
const DEFAULT_CACHE_SECTIONS = 4
const MAX_CACHE_SECTIONS = 64

function bytes(input, label) {
  if (input instanceof Uint8Array) return Uint8Array.from(input)
  if (input instanceof ArrayBuffer) return new Uint8Array(input.slice(0))
  throw new TypeError(`ROM ${label} must be Uint8Array or ArrayBuffer`)
}

function plain(value, label) {
  if (!value || Object.getPrototypeOf(value) !== Object.prototype) {
    throw new TypeError(`ROM ${label} must be a plain object`)
  }
  return value
}

function keys(value, allowed, label) {
  plain(value, label)
  const names = Object.keys(value)
  if (Reflect.ownKeys(value).length !== names.length ||
      names.some(key => {
        const property = Object.getOwnPropertyDescriptor(value, key)
        return !property.enumerable || !Object.hasOwn(property, 'value') ||
          !allowed.has(key)
      })) {
    throw new Error(`ROM ${label} has unknown fields`)
  }
}

function text(value, label) {
  if (typeof value !== 'string' || !value) {
    throw new Error(`ROM ${label} missing`)
  }
  return value
}

function identifier(value, label) {
  const id = text(value, label)
  if (!ID.test(id) || id.includes('//') || id.split('/').includes('..')) {
    throw new Error(`ROM ${label} is not a safe logical ID`)
  }
  return id
}

function dependency(value) {
  if (typeof value !== 'string' || !IMPORT.test(value) ||
      value.includes('//') || value.split('/').includes('..')) {
    throw new Error('ROM section imports are invalid')
  }
  return true
}

function count(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`ROM ${label} must be a nonnegative integer`)
  }
  return value
}

function checksum(value, label) {
  const result = text(value, label)
  if (!HEX.test(result)) throw new Error(`ROM ${label} must be SHA-256 hex`)
  return result.toLowerCase()
}

function canonical(value) {
  if (value === null || typeof value === 'boolean' ||
      typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || Object.is(value, -0)) {
      throw new TypeError('ROM canonical data must contain finite numbers')
    }
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']'
  plain(value, 'canonical data')
  return '{' + Object.keys(value).sort().map(key =>
    JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}'
}

function descriptor(value, codec, kind) {
  keys(value, PRESS_KEYS, 'Press descriptor')
  const { format, compression, factory, layers, role } = value
  const legacy = codec === 'press/gzip/v1' &&
    format === 'emlet/strong-press/v1' && compression === 'gzip' &&
    factory === 'base64' && ['bytes', 'engine'].includes(value.kind)
  const code = codec === 'layered/v2' && kind === 'code' &&
    format === layered.FORMAT && ['none', 'gzip'].includes(compression) &&
    factory === 'binary' && value.kind === 'engine' && role === 'code' &&
    layers?.length === layered.STAGES.length &&
    layered.STAGES.every((name, index) => layers[index]?.name === name)
  const data = codec === 'identity/v1' && kind !== 'code' &&
    format === 'emlet/binary-asset/v1' && compression === 'none' &&
    factory === 'none' && value.kind === 'bytes' && role === kind &&
    layers?.length === 0 && value.pressBytes === value.compressedBytes &&
    value.pressBytes === value.rawBytes &&
    value.pressSha256 === value.compressedSha256 &&
    value.pressSha256 === value.rawSha256
  if (!(legacy || code || data) ||
      !['bytes', 'engine', 'data', 'records', 'index', 'code', 'model']
        .includes(role) || !Array.isArray(layers)) {
    throw new Error('ROM Press descriptor is unsupported')
  }
  for (const key of ['name', 'version']) text(value[key], 'Press ' + key)
  for (const key of ['compressedBytes', 'pressBytes', 'rawBytes']) {
    count(value[key], 'Press ' + key)
  }
  for (const key of ['compressedSha256', 'pressSha256', 'rawSha256']) {
    checksum(value[key], 'Press ' + key)
  }
  return Object.freeze({ ...value, layers: value.layers.map(layer => {
    keys(layer, new Set(['name', 'pepper', 'salt']), 'Press layer')
    for (const key of ['name', 'pepper', 'salt']) {
      text(layer[key], 'layer ' + key)
    }
    return Object.freeze({ ...layer })
  }) })
}

function section(value) {
  keys(value, SECTION_KEYS, 'section')
  const id = identifier(value.id, 'section ID')
  if (!KINDS.has(value.kind)) {
    throw new Error('ROM section schema is unsupported')
  }
  const imports = value.imports
  if (!Array.isArray(imports) || imports.some(item => !dependency(item)) ||
      new Set(imports).size !== imports.length ||
      value.kind !== 'code' && imports.length) {
    throw new Error('ROM section imports are invalid')
  }
  const asset = value.artifact
  keys(asset, ARTIFACT_KEYS, 'artifact')
  const result = {
    artifact: Object.freeze({ bytes: count(asset.bytes, 'artifact bytes'),
      id: identifier(asset.id, 'artifact ID'),
      sha256: checksum(asset.sha256, 'artifact SHA-256') }),
    codec: value.codec,
    id,
    imports: Object.freeze(imports.slice()),
    kind: value.kind,
    press: descriptor(value.press, value.codec, value.kind),
    provenance: text(value.provenance, 'section provenance'),
    rawBytes: count(value.rawBytes, 'section rawBytes'),
    rawSha256: checksum(value.rawSha256, 'section rawSha256'),
    revision: text(value.revision, 'section revision'),
    source: text(value.source, 'section source'),
  }
  if (result.artifact.id !== id || result.artifact.bytes !==
      result.press.pressBytes || result.artifact.sha256 !==
      result.press.pressSha256 || result.rawBytes !== result.press.rawBytes ||
      result.rawSha256 !== result.press.rawSha256) {
    throw new Error('ROM section/Press identity differs')
  }
  return Object.freeze(result)
}

function manifest(value) {
  keys(value, ROOT_KEYS, 'manifest')
  if (value.format !== FORMAT || value.version !== VERSION) {
    throw new Error('Unsupported ROM manifest schema')
  }
  if (!Array.isArray(value.sections) || !value.sections.length) {
    throw new Error('ROM manifest needs sections')
  }
  const sections = value.sections.map(section)
  const ids = new Set()
  for (const item of sections) {
    if (ids.has(item.id)) {
      throw new Error('ROM manifest duplicates a section ID')
    }
    ids.add(item.id)
  }
  return Object.freeze({
    format: value.format,
    id: identifier(value.id, 'manifest ID'),
    revision: text(value.revision, 'manifest revision'),
    rootSha256: checksum(value.rootSha256, 'manifest rootSha256'),
    sections: Object.freeze(sections),
    version: value.version,
  })
}

function configuredLimits(value) {
  if (value === undefined) return DEFAULT_LIMITS
  keys(value, LIMIT_KEYS, 'limits')
  const limits = { ...DEFAULT_LIMITS }
  for (const key of Object.keys(value)) limits[key] = count(value[key], key)
  return Object.freeze(limits)
}

function checkLimits(checked, limits) {
  if (checked.sections.length > limits.maxSections) {
    throw new Error('ROM manifest exceeds section limit')
  }
  for (const item of checked.sections) {
    if (item.artifact.bytes > limits.maxArtifactBytes ||
        item.rawBytes > limits.maxSectionBytes) {
      throw new Error(`ROM section exceeds byte limit: ${item.id}`)
    }
    if (item.kind === 'code' &&
        (item.rawBytes > limits.maxCodeBytes ||
          item.imports.length > limits.maxImports)) {
      throw new Error(`ROM code section exceeds execution limit: ${item.id}`)
    }
  }
}

function validateRomLimits(checked, value) {
  const limits = configuredLimits(value)
  checkLimits(checked, limits)
  return limits
}

function cacheLimit(value) {
  if (value === undefined) return DEFAULT_CACHE_SECTIONS
  const limit = count(value, 'cacheSections')
  if (limit > MAX_CACHE_SECTIONS) {
    throw new Error(`ROM cacheSections must not exceed ${MAX_CACHE_SECTIONS}`)
  }
  return limit
}

function root(value) {
  const { rootSha256, ...unsigned } = value
  return unsigned
}

function hex(value) {
  let result = ''
  for (const byte of value) result += byte.toString(16).padStart(2, '0')
  return result
}

async function digest(sha256, input) {
  const result = await sha256(Uint8Array.from(input))
  if (typeof result === 'string' && HEX.test(result)) {
    return result.toLowerCase()
  }
  if (result instanceof Uint8Array || result instanceof ArrayBuffer) {
    const value = hex(bytes(result, 'sha256 result'))
    if (HEX.test(value)) return value
  }
  throw new Error('ROM sha256 must return SHA-256 hex or 32 bytes')
}

function cancelled(signal) {
  if (signal?.aborted) throw new Error('ROM read cancelled')
}

function wait(promise, signal) {
  cancelled(signal)
  if (!signal) return promise
  return new Promise((resolve, reject) => {
    const abort = () => reject(new Error('ROM read cancelled'))
    signal.addEventListener('abort', abort, { once: true })
    promise.then(value => {
      signal.removeEventListener('abort', abort)
      resolve(value)
    }, error => {
      signal.removeEventListener('abort', abort)
      reject(error)
    })
  })
}

function importsFor(item, value) {
  const imports = value === undefined ? Object.create(null) : value
  if (!imports || typeof imports !== 'object' || Array.isArray(imports)) {
    throw new TypeError('ROM imports must be an object')
  }
  const names = Object.keys(imports)
  if (Reflect.ownKeys(imports).length !== names.length ||
      names.some(name => !item.imports.includes(name))) {
    throw new Error('ROM imports contain an unknown dependency')
  }
  const allowed = Object.create(null)
  for (const name of item.imports) {
    if (!Object.hasOwn(imports, name)) {
      throw new Error(`ROM unknown dependency: ${name}`)
    }
    allowed[name] = imports[name]
  }
  return Object.freeze(allowed)
}

async function openRom(options = {}) {
  if (!options || typeof options !== 'object') {
    throw new TypeError('openRom options must be an object')
  }
  if (typeof options.read !== 'function' ||
      typeof options.sha256 !== 'function') {
    throw new TypeError('openRom requires read and sha256 host functions')
  }
  const checked = manifest(options.manifest)
  const limits = validateRomLimits(checked, options.limits)
  const expected = checksum(options.manifestSha256, 'caller manifest pin')
  const actual = await digest(options.sha256,
    new TextEncoder().encode(canonical(root(checked))))
  if (actual !== checked.rootSha256 || actual !== expected) {
    throw new Error('ROM manifest trust/hash mismatch')
  }
  const sections = new Map(checked.sections.map(item => [item.id, item]))
  const cache = new Map()
  const pending = new Map()
  const maxCache = cacheLimit(options.cacheSections)
  let disposed = false
  let disposing

  function assertOpen() {
    if (disposed) throw new Error('ROM is disposed')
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

  function acquired(item) {
    assertOpen()
    const present = cached(item.id)
    if (present) return Promise.resolve(present)
    const current = pending.get(item.id)
    if (current) return current.promise

    const controller = new AbortController()
    const entry = { controller, promise: undefined }
    entry.promise = Promise.resolve().then(async () => {
      assertOpen()
      const packed = bytes(await options.read(Object.freeze({
        ...item.artifact,
      }), { signal: controller.signal }), 'host asset')
      assertOpen()
      if (packed.length !== item.artifact.bytes) {
        throw new Error('ROM artifact byte length mismatch')
      }
      const artifactHash = await digest(options.sha256, packed)
      assertOpen()
      if (artifactHash !== item.artifact.sha256) {
        throw new Error('ROM artifact SHA-256 mismatch')
      }
      const raw = item.codec === 'identity/v1' ? packed :
        await openPress(packed, item.press, {
          inflate: options.inflate,
          sha256: options.sha256,
          subtle: options.subtle,
        })
      assertOpen()
      const stable = Uint8Array.from(raw)
      remember(item.id, stable)
      return stable
    }).finally(() => {
      if (pending.get(item.id) === entry) pending.delete(item.id)
    })
    pending.set(item.id, entry)
    return entry.promise
  }

  async function read(id, readOptions = {}) {
    assertOpen()
    if (!readOptions || typeof readOptions !== 'object') {
      throw new TypeError('ROM read options must be an object')
    }
    const item = sections.get(identifier(id, 'read section ID'))
    if (!item) throw new Error('ROM section is unknown')
    cancelled(readOptions.signal)
    const value = await wait(acquired(item), readOptions.signal)
    assertOpen()
    cancelled(readOptions.signal)
    return Uint8Array.from(value)
  }

  async function execute(id, executeOptions = {}) {
    assertOpen()
    if (!executeOptions || typeof executeOptions !== 'object') {
      throw new TypeError('ROM execute options must be an object')
    }
    const item = sections.get(identifier(id, 'execute section ID'))
    if (!item || item.kind !== 'code') {
      throw new Error('ROM code section unknown')
    }
    if (typeof executeOptions.authorize !== 'function') {
      throw new Error('ROM executable section is not authorized')
    }
    const authorized = await executeOptions.authorize(
      Object.freeze({ ...item }),
      checked,
    )
    assertOpen()
    if (authorized !== true) {
      throw new Error('ROM executable section is not authorized')
    }
    const imports = importsFor(item, executeOptions.imports)
    const sourceBytes = await read(item.id, executeOptions)
    assertOpen()
    if (sourceBytes.length > limits.maxCodeBytes) {
      throw new Error(`ROM code section exceeds execution limit: ${item.id}`)
    }
    const source = new TextDecoder('utf-8', { fatal: true }).decode(sourceBytes)
    assertOpen()
    const module = executeOptions.module ?? { exports: {} }
    if (!module || typeof module !== 'object' ||
        !Object.hasOwn(module, 'exports')) {
      throw new TypeError('ROM CJS module host requires exports')
    }
    const require = name => {
      if (!item.imports.includes(name) || !Object.hasOwn(imports, name)) {
        throw new Error(`ROM unknown dependency: ${name}`)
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
      throw new Error(`ROM CJS factory execution failed: ${error.message}`)
    }
    return module.exports
  }

  function dispose() {
    if (disposing) return disposing
    disposed = true
    const entries = [...pending.values()]
    for (const entry of entries) entry.controller.abort()
    cache.clear()
    disposing = Promise.allSettled(entries.map(entry => entry.promise))
      .then(() => undefined)
    return disposing
  }

  return Object.freeze({ dispose, execute, manifest: checked, read })
}

export {
  FORMAT,
  VERSION,
  canonical,
  validateRomLimits,
  layered,
  manifest as validateManifest,
  openRom,
}
