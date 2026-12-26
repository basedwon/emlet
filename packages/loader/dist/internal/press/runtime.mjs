
import { FORMAT as LAYERED, openLayered } from './layered.mjs'

const FORMAT = 'emlet/strong-press/v1'
const BINARY = 'emlet/binary-asset/v1'
const HEX = /^[0-9a-f]{64}$/i

function asBytes(input, label) {
  if (input instanceof Uint8Array)
    return Uint8Array.from(input)

  if (input instanceof ArrayBuffer)
    return new Uint8Array(input.slice(0))

  throw new TypeError(`${label} must be Uint8Array or ArrayBuffer`)
}

function requireText(value, label) {
  if (typeof value !== 'string' || !value)
    throw new Error(`Press descriptor ${label} is required`)

  return value
}

function requireHash(value, label) {
  const hash = requireText(value, label)

  if (!HEX.test(hash))
    throw new Error(`Press descriptor ${label} must be SHA-256 hex`)

  return hash.toLowerCase()
}

function requireBytes(value, label) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new Error(`Press descriptor ${label} must be a nonnegative integer`)

  return value
}

function validateDescriptor(descriptor) {
  if (!descriptor || typeof descriptor !== 'object')
    throw new TypeError('Press descriptor must be an object')

  const { format, kind, compression, factory } = descriptor
  if (!(format === FORMAT && compression === 'gzip' &&
          factory === 'base64' && ['bytes', 'engine'].includes(kind) ||
        format === LAYERED && ['none', 'gzip'].includes(compression) &&
          factory === 'binary' && kind === 'engine' ||
        format === BINARY && compression === 'none' &&
          factory === 'none' && kind === 'bytes')) {
    throw new Error('Unsupported Press descriptor format, codec or kind')
  }

  return {
    pressBytes: requireBytes(descriptor.pressBytes, 'pressBytes'),
    pressSha256: requireHash(descriptor.pressSha256, 'pressSha256'),
    compressedBytes: requireBytes(
      descriptor.compressedBytes,
      'compressedBytes',
    ),
    compressedSha256: requireHash(
      descriptor.compressedSha256,
      'compressedSha256',
    ),
    rawBytes: requireBytes(descriptor.rawBytes, 'rawBytes'),
    rawSha256: requireHash(descriptor.rawSha256, 'rawSha256'),
  }
}

function hex(bytes) {
  let out = ''

  for (const value of bytes)
    out += value.toString(16).padStart(2, '0')

  return out
}

async function digest(sha256, input) {
  const result = await sha256(Uint8Array.from(input))

  if (typeof result === 'string' && HEX.test(result))
    return result.toLowerCase()

  if (result instanceof Uint8Array || result instanceof ArrayBuffer) {
    const value = hex(asBytes(result, 'sha256 result'))

    if (HEX.test(value))
      return value
  }

  throw new Error('sha256 must return a 64-character hex digest or 32 bytes')
}

async function verify(sha256, input, expected, label) {
  const actual = await digest(sha256, input)

  if (actual !== expected)
    throw new Error(`Press ${label} SHA-256 mismatch`)
}

function base64Bytes(value) {
  if (typeof value !== 'string' || !value.length)
    throw new Error('Press factory must return Base64 text')

  if (typeof atob !== 'function')
    throw new Error('Press runtime needs standard atob for Base64')

  let raw

  try {
    raw = atob(value)
  } catch (err) {
    throw new Error('Press factory returned invalid Base64')
  }

  const out = new Uint8Array(raw.length)

  for (let ii = 0; ii < raw.length; ii++)
    out[ii] = raw.charCodeAt(ii)

  return out
}

function join(chunks, length) {
  const out = new Uint8Array(length)
  let offset = 0

  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }

  return out
}

async function streamInflate(compressed, maxOutputBytes) {
  if (
    typeof DecompressionStream !== 'function' ||
    typeof Blob !== 'function'
  ) {
    throw new Error('Press runtime needs inflate or DecompressionStream')
  }

  const stream = new Blob([compressed])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'))
  const reader = stream.getReader()
  const chunks = []
  let length = 0

  try {
    while (true) {
      const next = await reader.read()

      if (next.done)
        break

      const chunk = asBytes(next.value, 'decompressed chunk')
      length += chunk.length

      if (length > maxOutputBytes) {
        await reader.cancel('Press decompression bound exceeded')
        throw new Error('Press decompression exceeds rawBytes bound')
      }

      chunks.push(chunk)
    }
  } finally {
    reader.releaseLock()
  }

  return join(chunks, length)
}

async function inflate(compressed, descriptor, options) {
  const limit = descriptor.rawBytes

  if (typeof options.inflate === 'function') {
    const output = await options.inflate(Uint8Array.from(compressed), {
      compression: descriptor.compression,
      maxOutputBytes: limit,
    })
    const raw = asBytes(output, 'inflate result')

    if (raw.length > limit)
      throw new Error('Press decompression exceeds rawBytes bound')

    return raw
  }

  return streamInflate(compressed, limit)
}

async function openPress(input, descriptor, options = {}) {
  const started = performance.now()
  const timings = {}
  const outer = asBytes(input, 'Press bytes')
  const checked = validateDescriptor(descriptor)

  if (typeof options.sha256 !== 'function')
    throw new TypeError('openPress requires options.sha256')

  if (outer.length !== checked.pressBytes)
    throw new Error('Press outer byte length mismatch')

  await verify(options.sha256, outer, checked.pressSha256, 'outer')
  timings.outerVerifyMs = performance.now() - started
  const decoding = performance.now()
  let compressed
  if (descriptor.format === LAYERED) {
    compressed = await openLayered(outer, options.subtle ?? globalThis.crypto?.subtle)
  } else if (descriptor.format === BINARY) {
    compressed = outer
  } else {
    let factory
    try {
      factory = Reflect.construct(Function, [new TextDecoder().decode(outer)])()
    } catch (err) {
      throw new Error(`Press factory decode failed: ${err.message}`)
    }
    const decodingBase64 = performance.now()
    compressed = base64Bytes(factory)
    timings.base64Ms = performance.now() - decodingBase64
  }
  timings.factoryMs = performance.now() - decoding

  if (compressed.length !== checked.compressedBytes)
    throw new Error('Press compressed byte length mismatch')

  const compressedVerify = performance.now()
  await verify(
    options.sha256,
    compressed,
    checked.compressedSha256,
    'compressed',
  )

  timings.compressedVerifyMs = performance.now() - compressedVerify
  const inflating = performance.now()
  const raw = descriptor.compression === 'none' ? compressed :
    await inflate(compressed,
      { ...checked, compression: descriptor.compression }, options)
  timings.inflateMs = performance.now() - inflating

  if (raw.length !== checked.rawBytes)
    throw new Error('Press raw byte length mismatch')

  const rawVerify = performance.now()
  await verify(options.sha256, raw, checked.rawSha256, 'raw')
  timings.rawVerifyMs = performance.now() - rawVerify
  timings.totalMs = performance.now() - started
  options.onTiming?.(Object.freeze(timings))
  return raw
}

export {
  openPress,
}

async function openRom(options) {
  const runtime = await import('./rom.mjs')
  return runtime.openRom(options)
}

export {
  openRom,
}
