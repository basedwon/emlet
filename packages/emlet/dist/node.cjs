// Async initialization is shared with the native ESM entry; Text stays sync
// on the resulting instance. No Image/native imports on require().

exports.Emlet = Object.freeze({
  async packs() {
    const { Emlet } = await import('./node.mjs')
    return Emlet.packs()
  },
  async vocabulary() {
    const { Emlet } = await import('./node.mjs')
    return Emlet.vocabulary()
  },
  async create(options) {
    // Capture selection before the asynchronous ESM boundary. Resource/cache
    // handles stay borrowed; validate through the shared session contract.
    const selected = options && typeof options === 'object' &&
      !Array.isArray(options) ? { ...options } : options
    if (selected?.image && typeof selected.image === 'object' &&
        !Array.isArray(selected.image)) {
      selected.image = { ...selected.image }
      if (selected.image.model) {
        selected.image.model = { ...selected.image.model }
      }
    }
    if (selected?.model && typeof selected.model === 'object') {
      selected.model = { ...selected.model }
    }
    if (selected?.pack && typeof selected.pack === 'object') {
      selected.pack = { ...selected.pack,
        descriptor: structuredClone(selected.pack.descriptor) }
    }
    const { Emlet } = await import('./node.mjs')
    return Emlet.create(selected)
  },
})
