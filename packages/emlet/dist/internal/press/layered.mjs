// packages/press/runtime/layered.mjs

const FORMAT = 'emlet/layered-press/v2'
const MAGIC = 'PRESS2\r\n'
const TAG_BYTES = 16
const PREFIX_BYTES = 40
const FRAME_BYTES = 68
const STAGES = Object.freeze(['open', 'shell', 'core'])
const HEADER_BYTES = PREFIX_BYTES + FRAME_BYTES * STAGES.length
const LIMIT = 4 * 1024 * 1024
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })

function join(...parts) {
  const result = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0))
  let offset = 0
  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }
  return result
}

function equal(a, b) {
  return a.length === b.length && a.every((value, i) => value === b[i])
}

function requestHash(label, ...parts) {
  return ['sha256', join(encoder.encode(`${FORMAT}/${label}\0`), ...parts)]
}

function* initialSkillet(prefix) {
  return yield requestHash('boot/skillet', prefix)
}

function* pepperFor(stage, salt) {
  // A fixed, bounded version of the donor's pepper search. The publisher
  // writes the reached value; a reader never hunts for an arbitrary nonce.
  let pepper = salt
  const rounds = 2 + STAGES.indexOf(stage)
  for (let i = 0; i < rounds; i++) {
    pepper = yield requestHash(stage + '/pepper', pepper)
  }
  return pepper.subarray(0, 16)
}

function* deriveLayer(options) {
  const { stage, prefix, frame, previous, skillet } = options
  const salt = frame.subarray(4, 20)
  const pepper = yield* pepperFor(stage, salt)
  if (!equal(pepper, frame.subarray(20, 36))) {
    throw new Error(`Press ${stage} pepper mismatch`)
  }
  const next = yield requestHash(stage + '/skillet', skillet, salt, pepper)
  const associated = join(prefix, encoder.encode(stage), frame)
  const key = yield requestHash(stage + '/key', next, previous, associated)
  const nonce = yield requestHash(stage + '/nonce', next, previous, associated)
  return { skillet: next, key, nonce: nonce.subarray(0, 12), associated }
}

function parse(input) {
  if (!(input instanceof Uint8Array) || input.length < HEADER_BYTES ||
      input.length > LIMIT || !equal(input.subarray(0, 8),
        encoder.encode(MAGIC))) {
    throw new Error('Press layered header is invalid')
  }
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength)
  let offset = HEADER_BYTES
  const records = STAGES.map((stage, index) => {
    const start = PREFIX_BYTES + FRAME_BYTES * index
    const length = view.getUint32(start, true)
    if (length <= TAG_BYTES || length > LIMIT ||
        length > input.length - offset) {
      throw new Error(`Press ${stage} frame exceeds its bound`)
    }
    const frame = input.subarray(start, start + FRAME_BYTES)
    const body = input.subarray(offset, offset += length)
    return { stage, frame, body }
  })
  if (offset !== input.length) throw new Error('Press layered trailing bytes')
  return { prefix: input.subarray(0, PREFIX_BYTES), records }
}

function compile(source, names) {
  // The enclosing ROM must pin the outer bytes before invoking Boot. This
  // compiles verified first-party code; it is not an untrusted-code sandbox.
  return Reflect.construct(Function, [...names, decoder.decode(source)])
}

function* boot(input) {
  const { prefix, records } = parse(input)
  let skillet = yield* initialSkillet(prefix)
  let previous = yield requestHash('boot/checksum', prefix)
  let next = 0

  function* release(stage) {
    const record = records[next]
    if (record?.stage !== stage) throw new Error('Press layer order mismatch')
    next++
    const keys = yield* deriveLayer({ ...record, prefix, previous, skillet })
    const clear = yield ['decrypt', { ...keys, body: record.body }]
    const checksum = yield requestHash(stage + '/checksum', clear)
    if (!equal(checksum, record.frame.subarray(36, 68))) {
      throw new Error(`Press ${stage} checksum mismatch`)
    }
    previous = checksum
    skillet = keys.skillet
    return clear
  }

  const open = compile(yield* release('open'), ['unlock', 'diversion'])
  // Deliberate private decoy, not a fake public API or a side effect. Its
  // alternate branch never receives the checked Shell capability.
  const diversion = Object.freeze(Object.create(null))
  function* shell() {
    const run = compile(yield* release('shell'), ['unlock'])
    return yield* run(() => release('core'))
  }
  const core = yield* open(shell, diversion)
  if (next !== STAGES.length || !(core instanceof Uint8Array)) {
    throw new Error('Press did not release Core')
  }
  return core
}

function driveSync(iterator, host) {
  let step = iterator.next()
  while (!step.done) {
    const [operation, payload] = step.value
    step = iterator.next(host[operation](payload))
  }
  return step.value
}

async function openLayered(input, subtle = globalThis.crypto?.subtle) {
  if (!subtle) throw new Error('Layered Press requires Web Crypto')
  const host = {
    async sha256(bytes) {
      return new Uint8Array(await subtle.digest('SHA-256', bytes))
    },
    async decrypt(options) {
      const { key, nonce, associated, body } = options
      const material = await subtle.importKey('raw', key, 'AES-GCM', false,
        ['decrypt'])
      try {
        return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM',
          iv: nonce, additionalData: associated }, material, body))
      } catch {
        throw new Error('Press layer authentication failed')
      }
    },
  }
  const iterator = boot(input)
  let step = iterator.next()
  while (!step.done) {
    const [operation, payload] = step.value
    step = iterator.next(await host[operation](payload))
  }
  return step.value
}

export { FORMAT, MAGIC, TAG_BYTES, PREFIX_BYTES, FRAME_BYTES, HEADER_BYTES,
  STAGES, LIMIT, boot, deriveLayer, driveSync, initialSkillet, openLayered,
  pepperFor, requestHash }
