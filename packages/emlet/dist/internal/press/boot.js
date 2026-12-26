
// START

function boot(romString) {
  const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#'
  const BASE = ALPHABET.length
  const UINT32_MAX = 0xffffffff
  const decode = Object.create(null)
  const textEncoder = new TextEncoder()
  const textDecoder = new TextDecoder()

  for (let ii = 0; ii < ALPHABET.length; ii++)
    decode[ALPHABET[ii]] = ii

  function decodeB85(payload) {
    if (!payload.length)
      throw new Error('Base85 payload is missing length header')

    if (payload.length % 5)
      throw new Error('Base85 payload length must be a multiple of 5, got ' + payload.length)

    const packed = new Uint8Array(payload.length / 5 * 4)
    const view = new DataView(packed.buffer)
    let offset = 0

    for (let ii = 0; ii < payload.length; ii += 5) {
      let value = 0

      for (let jj = 0; jj < 5; jj++) {
        const ch = payload[ii + jj]
        const code = decode[ch]

        if (code === undefined)
          throw new Error('Invalid Base85 character "' + ch + '" at offset ' + (ii + jj))

        value = value * BASE + code
      }

      if (value > UINT32_MAX)
        throw new Error('Base85 group at offset ' + ii + ' exceeds 32-bit range')

      view.setUint32(offset, value, true)
      offset += 4
    }

    const originalLength = view.getUint32(0, true)
    const end = 4 + originalLength

    if (end > packed.length)
      throw new Error('Base85 length header exceeds decoded bytes: expected ' + originalLength + ', got ' + (packed.length - 4))

    const padding = packed.length - end

    if (padding > 3)
      throw new Error('Base85 payload has invalid padded length: ' + padding + ' extra bytes')

    for (let ii = end; ii < packed.length; ii++) {
      if (packed[ii] !== 0)
        throw new Error('Base85 payload has non-zero padding byte at decoded offset ' + ii)
    }

    return packed.slice(4, end)
  }

  function decodeLPE(bytes, offset) {
    if (offset < 0 || offset >= bytes.length)
      throw new Error('LPE offset out of range: ' + offset)

    const lenLen = bytes[offset]

    if (lenLen < 1 || lenLen > 4)
      throw new Error('Invalid LPE length-byte count ' + lenLen + ' at offset ' + offset)

    const start = offset + 1 + lenLen

    if (start > bytes.length)
      throw new Error('Malformed LPE header at offset ' + offset)

    let len = 0

    for (let ii = 0; ii < lenLen; ii++)
      len += bytes[offset + 1 + ii] * (256 ** ii)

    const end = start + len

    if (end > bytes.length)
      throw new Error('LPE payload length exceeds ROM bytes at offset ' + offset + ': expected ' + len + ', got ' + (bytes.length - start))

    return [
      bytes.slice(start, end),
      end,
    ]
  }

  function hex32(value) {
    return '0x' + (value >>> 0).toString(16).padStart(8, '0')
  }

  function hash32(bytes) {
    let hash = 0x811c9dc5

    for (let ii = 0; ii < bytes.length; ii++) {
      hash ^= bytes[ii]
      hash = Math.imul(hash, 0x01000193) >>> 0
    }

    return hash >>> 0
  }

  function verifyHash32(name, bytes, expected) {
    const actual = hash32(bytes)

    if (actual !== (expected >>> 0))
      throw new Error(name + ' checksum mismatch: expected ' + hex32(expected) + ', got ' + hex32(actual))

    return bytes
  }

  function seedFromKey(keyBytes) {
    let seed = 0x811c9dc5

    for (let ii = 0; ii < keyBytes.length; ii++) {
      seed ^= keyBytes[ii]
      seed = Math.imul(seed, 0x01000193) >>> 0
    }

    return seed || 0x9e3779b9
  }

  function cryptBytes(bytes, keyBytes) {
    if (!keyBytes.length)
      throw new Error('Crypt key must not be empty')

    const out = new Uint8Array(bytes.length)
    let state = seedFromKey(keyBytes)

    for (let ii = 0; ii < bytes.length; ii++) {
      state ^= keyBytes[ii % keyBytes.length]
      state ^= ii
      state = Math.imul(state + 0x6d2b79f5, 0x85ebca6b) >>> 0
      state ^= state >>> 13

      const mask = (state >>> ((ii % 4) * 8)) & 0xff
      out[ii] = bytes[ii] ^ mask
    }

    return out
  }

  function fromB64(value) {
    const raw = atob(value || '')
    const bytes = new Uint8Array(raw.length)

    for (let ii = 0; ii < raw.length; ii++)
      bytes[ii] = raw.charCodeAt(ii)

    return bytes
  }

  function concatBytes(parts) {
    let total = 0

    for (const part of parts)
      total += part.length

    const out = new Uint8Array(total)
    let offset = 0

    for (const part of parts) {
      out.set(part, offset)
      offset += part.length
    }

    return out
  }

  function deriveLayerKey(keyBytes, layer, index) {
    const salt = fromB64(layer.salt || '')
    const pepper = fromB64(layer.pepper || '')
    const name = textEncoder.encode(layer.name || 'layer-' + index)
    const material = concatBytes([
      keyBytes,
      name,
      salt,
      pepper,
      Uint8Array.from([
        index & 0xff,
        (index >>> 8) & 0xff,
      ]),
    ])
    const out = new Uint8Array(32)
    let state = seedFromKey(material)

    for (let ii = 0; ii < out.length; ii++) {
      state ^= material[ii % material.length]
      state ^= Math.imul(ii + 1, 0x9e3779b9)
      state = Math.imul(
        state ^ (state >>> 16),
        0x85ebca6b,
      ) >>> 0
      state = Math.imul(
        state ^ (state >>> 13),
        0xc2b2ae35,
      ) >>> 0
      out[ii] = (state >>> ((ii % 4) * 8)) & 0xff
    }

    return out
  }

  function cryptLayers(bytes, keyBytes, layers) {
    let out = bytes.slice()

    for (let ii = layers.length - 1; ii >= 0; ii--) {
      const layerKey = deriveLayerKey(keyBytes, layers[ii], ii)

      out = cryptBytes(out, layerKey)
      layerKey.fill(0)
    }

    return out
  }

  function readChunks(rom, config, offset) {
    if (!Array.isArray(config.chunks) || !config.chunks.length)
      throw new Error('ROM is missing chunk metadata')

    const keyBytes = textEncoder.encode(config.key || '')
    const chunks = []

    for (let ii = 0; ii < config.chunks.length; ii++) {
      const meta = config.chunks[ii]
      const encryptedChunk = decodeLPE(rom, offset)
      const encrypted = encryptedChunk[0]

      if (encrypted.length !== meta.encryptedBytes)
        throw new Error(meta.name + ' encrypted length mismatch')

      const plain = config.version >= 2
        ? cryptLayers(encrypted, keyBytes, config.layers || [])
        : cryptBytes(encrypted, keyBytes)
      const bytes = verifyHash32(meta.name, plain, meta.hash)

      if (bytes.length !== meta.bytes)
        throw new Error(meta.name + ' plaintext length mismatch')

      chunks.push({
        meta,
        bytes,
        text: textDecoder.decode(bytes),
      })

      offset = encryptedChunk[1]
    }

    if (offset !== rom.length)
      throw new Error('ROM has ' + (rom.length - offset) + ' trailing bytes')

    return chunks
  }

  function getChunk(chunks, name) {
    for (let ii = 0; ii < chunks.length; ii++) {
      if (chunks[ii].meta.name === name || chunks[ii].meta.type === name)
        return chunks[ii]
    }

    throw new Error('ROM is missing ' + name + ' chunk')
  }

  function injectCss(css) {
    const style = document.createElement('style')
    style.textContent = css
    document.head.appendChild(style)
  }

  const rom = decodeB85(romString)
  const configChunk = decodeLPE(rom, 0)
  const config = JSON.parse(textDecoder.decode(configChunk[0]))

  if (
    config.format !== 'press-core-rom' ||
    (config.version !== 1 && config.version !== 2)
  ) {
    throw new Error('Unsupported ROM format')
  }

  if (
    config.version >= 2 &&
    (!Array.isArray(config.layers) || !config.layers.length)
  ) {
    throw new Error('Layered ROM is missing layer metadata')
  }

  const chunks = readChunks(rom, config, configChunk[1])
  const payload = chunks[0] && chunks[0].text

  if (config.type === 'js')
    return Reflect.construct(Function, [payload]).call()

  if (config.type === 'html') {
    document.open()
    document.write(payload)
    document.close()
    return
  }

  if (config.type === 'bundle') {
    const css = getChunk(chunks, 'css')
    const js = getChunk(chunks, 'js')

    injectCss(css.text)
    return Reflect.construct(Function, [js.text]).call()
  }

  throw new Error('Unsupported press target type: ' + config.type)
}

return boot

// END
