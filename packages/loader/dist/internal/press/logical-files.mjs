
const FORMAT = 'emlet/press-logical-files/v1'
const VERSION = 1
const HEX = /^[0-9a-f]{64}$/i
const NAME = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/
const ROOT_KEYS = new Set(['files', 'format', 'rom', 'version'])
const ROM_KEYS = new Set(['id', 'revision', 'rootSha256'])
const FILE_KEYS = new Set(['catalog', 'name', 'segments', 'size'])
const SEGMENT_KEYS = new Set([
  'fileOffset', 'length', 'section', 'sectionOffset',
])
const DEFAULT_MAX_RANGE = 8 * 1024 * 1024
const DEFAULT_MAX_SEGMENT = 8 * 1024 * 1024

function plain(value, label) {
  if (!value || Object.getPrototypeOf(value) !== Object.prototype) {
    throw new TypeError(`Logical file ${label} must be a plain object`)
  }
  return value
}

function keys(value, allowed, label) {
  plain(value, label)
  const names = Object.keys(value)
  if (Reflect.ownKeys(value).length !== names.length ||
      names.some(name => {
        const property = Object.getOwnPropertyDescriptor(value, name)
        return !property.enumerable || !Object.hasOwn(property, 'value') ||
          !allowed.has(name)
      })) {
    throw new Error(`Logical file ${label} has unknown fields`)
  }
}

function text(value, label) {
  if (typeof value !== 'string' || !value) {
    throw new TypeError(`Logical file ${label} must be nonempty text`)
  }
  return value
}

function name(value, label) {
  const result = text(value, label)
  if (!NAME.test(result) || result.includes('//') ||
      result.split('/').includes('..')) {
    throw new Error(`Logical file ${label} is unsafe`)
  }
  return result
}

function count(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`Logical file ${label} must be a nonnegative integer`)
  }
  return value
}

function hash(value, label) {
  const result = text(value, label)
  if (!HEX.test(result)) {
    throw new TypeError(`Logical file ${label} must be SHA-256 hex`)
  }
  return result.toLowerCase()
}

function limit(value, label, fallback) {
  if (value === undefined) return fallback
  const result = count(value, label)
  if (!result) throw new Error(`Logical file ${label} must be positive`)
  return result
}

function mappedFile(value, sections) {
  keys(value, FILE_KEYS, 'mapping file')
  const fileName = name(value.name, 'name')
  const size = count(value.size, 'size')
  if (typeof value.catalog !== 'boolean' || !Array.isArray(value.segments) ||
      !value.segments.length) {
    throw new TypeError('Logical file mapping file is invalid')
  }
  let expected = 0
  const segments = value.segments.map(input => {
    keys(input, SEGMENT_KEYS, 'mapping segment')
    const fileOffset = count(input.fileOffset, 'segment fileOffset')
    const sectionOffset = count(input.sectionOffset, 'segment sectionOffset')
    const length = count(input.length, 'segment length')
    const section = sections.get(name(input.section, 'segment section'))
    if (!section || !length || fileOffset !== expected ||
        sectionOffset + length > section.rawBytes) {
      throw new Error('Logical file mapping segment bounds are invalid')
    }
    expected += length
    return Object.freeze({
      fileOffset,
      length,
      section: section.id,
      sectionOffset,
    })
  })
  if (expected !== size) {
    throw new Error('Logical file mapping does not cover file size')
  }
  return Object.freeze({
    catalog: value.catalog,
    name: fileName,
    segments: Object.freeze(segments),
    size,
  })
}

function checkedMapping(value, manifest) {
  keys(value, ROOT_KEYS, 'mapping')
  if (value.format !== FORMAT || value.version !== VERSION) {
    throw new Error('Unsupported logical file mapping schema')
  }
  keys(value.rom, ROM_KEYS, 'mapping ROM')
  if (text(value.rom.id, 'ROM ID') !== manifest.id ||
      text(value.rom.revision, 'ROM revision') !== manifest.revision ||
      hash(value.rom.rootSha256, 'ROM rootSha256') !== manifest.rootSha256) {
    throw new Error('Logical file mapping ROM identity differs')
  }
  if (!Array.isArray(value.files) || !value.files.length) {
    throw new TypeError('Logical file mapping needs files')
  }
  const sections = new Map(manifest.sections.map(section => [
    section.id,
    section,
  ]))
  const files = value.files.map(file => mappedFile(file, sections))
  const names = new Set()
  for (const file of files) {
    if (names.has(file.name)) {
      throw new Error('Logical file mapping duplicates a file name')
    }
    names.add(file.name)
  }
  return Object.freeze({
    files: Object.freeze(files),
    format: value.format,
    rom: Object.freeze({ ...value.rom }),
    version: value.version,
  })
}

function adapters(value) {
  plain(value, 'codec adapters')
  for (const name of ['sha256', 'inflate', 'brotli', 'charge']) {
    if (typeof value[name] !== 'function') {
      throw new TypeError(`Logical file codec adapter ${name} is required`)
    }
  }
  return Object.freeze({
    brotli: value.brotli,
    charge: value.charge,
    inflate: value.inflate,
    sha256: value.sha256,
  })
}

function createLogicalFileHost(options = {}) {
  plain(options, 'options')
  const rom = options.rom
  if (!rom || typeof rom.read !== 'function' ||
      typeof rom.dispose !== 'function' || !rom.manifest) {
    throw new TypeError('Logical file host requires an open ROM')
  }
  const mapping = checkedMapping(options.mapping, rom.manifest)
  const codecs = adapters(options.codecs)
  const ownership = options.ownership === undefined ? 'borrowed' :
    options.ownership
  if (ownership !== 'borrowed' && ownership !== 'owned') {
    throw new TypeError('Logical file host ownership must be borrowed or owned')
  }
  const maxRangeBytes = limit(options.maxRangeBytes, 'maxRangeBytes',
    DEFAULT_MAX_RANGE)
  const maxSegmentBytes = limit(options.maxSegmentBytes, 'maxSegmentBytes',
    DEFAULT_MAX_SEGMENT)
  const files = new Map(mapping.files.map(file => [file.name, file]))
  const sections = new Map(rom.manifest.sections.map(section => [
    section.id,
    section,
  ]))
  for (const file of mapping.files) {
    for (const segment of file.segments) {
      if (sections.get(segment.section).rawBytes > maxSegmentBytes) {
        throw new Error('Logical file mapping section exceeds segment bound')
      }
    }
  }
  let disposed = false
  let disposing

  function open() {
    if (disposed) throw new Error('Logical file host is disposed')
  }

  function file(name) {
    const result = files.get(name)
    if (!result) throw new Error('Logical file is unknown')
    return result
  }

  async function read(fileName, maxBytes) {
    open()
    const item = file(name(fileName, 'read name'))
    const bound = count(maxBytes, 'read limit')
    if (!item.catalog) throw new Error('Logical file is range-only')
    if (item.size > bound) throw new Error('Runtime file exceeds bound')
    return range(fileName, 0, item.size)
  }

  async function range(fileName, offset, length) {
    open()
    const item = file(name(fileName, 'range name'))
    const start = count(offset, 'range offset')
    const bytes = count(length, 'range length')
    if (bytes > maxRangeBytes || start + bytes > item.size) {
      throw new Error('Logical file range exceeds bound')
    }
    if (!bytes) return new Uint8Array()
    const end = start + bytes
    const pieces = []
    let written = 0
    for (const segment of item.segments) {
      const segmentEnd = segment.fileOffset + segment.length
      const from = Math.max(start, segment.fileOffset)
      const to = Math.min(end, segmentEnd)
      if (from >= to) continue
      const raw = await rom.read(segment.section)
      open()
      const sectionStart = segment.sectionOffset + from - segment.fileOffset
      const part = raw.slice(sectionStart, sectionStart + to - from)
      if (part.length !== to - from) {
        throw new Error('Logical file protected section changed length')
      }
      pieces.push(part)
      written += part.length
    }
    if (written !== bytes) {
      throw new Error('Logical file mapping range is incomplete')
    }
    const out = new Uint8Array(bytes)
    let target = 0
    for (const part of pieces) {
      out.set(part, target)
      target += part.length
    }
    return out
  }

  async function size(fileName) {
    open()
    const item = files.get(name(fileName, 'size name'))
    return item ? item.size : -1
  }

  function dispose() {
    if (disposing) return disposing
    disposed = true
    disposing = (ownership === 'owned' ? Promise.resolve(rom.dispose()) :
      Promise.resolve()).then(() => undefined)
    return disposing
  }

  return Object.freeze({
    brotli: codecs.brotli,
    charge: codecs.charge,
    dispose,
    inflate: codecs.inflate,
    range,
    read,
    sha256: codecs.sha256,
    size,
  })
}

export {
  FORMAT,
  VERSION,
  createLogicalFileHost,
}
