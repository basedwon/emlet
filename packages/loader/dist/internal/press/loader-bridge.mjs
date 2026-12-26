
const ID = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/
const HASH = /^[a-f0-9]{64}$/

function safe(value, label) {
  if (typeof value !== 'string' || !ID.test(value) || value.includes('//') ||
      value.split('/').includes('..')) {
    throw new TypeError(`ROM Loader ${label} must be a safe ID`)
  }
  return value
}

function modelId(section) {
  return 'section-' + section.artifact.id
}

function checkedManifest(manifest) {
  if (!manifest || !Array.isArray(manifest.sections)) {
    throw new TypeError('ROM Loader manifest sections are required')
  }
  return manifest
}

function createLoaderRomProvider(options = {}) {
  const manifest = checkedManifest(options.manifest)
  const id = safe(options.id || 'emlet-press-rom', 'provider ID')
  const urls = options.urls
  const license = options.license
  if (!urls || typeof urls !== 'object' || !license?.id || !license?.url) {
    throw new TypeError('ROM Loader URLs and license are required')
  }
  const models = manifest.sections.map(section => {
    const url = urls[section.artifact.id]
    safe(section.artifact.id, 'artifact ID')
    if (typeof url !== 'string' || !/^https?:|^file:/.test(url) ||
        !HASH.test(section.artifact.sha256)) {
      throw new TypeError('ROM Loader needs absolute pinned artifact URLs')
    }
    return {
      artifacts: [{ id: 'press', sha256: section.artifact.sha256,
        size: section.artifact.bytes, url }],
      availability: 'available',
      capabilities: { readRom: { input: 'none', output: 'bytes' } },
      id: modelId(section),
      languages: ['*'],
      license: { id: license.id, url: license.url },
      platforms: ['node', 'browser'],
      revision: section.revision,
    }
  })
  return {
    id,
    models,
    async open(row, context) {
      return {
        readRom() {
          return Uint8Array.from(context.artifacts.press)
        },
        async release() {},
      }
    },
  }
}

function createLoaderRomRead(options = {}) {
  if (!options.loader || typeof options.loader.load !== 'function') {
    throw new TypeError('ROM Loader bridge needs loader.load()')
  }
  const manifest = checkedManifest(options.manifest)
  const providerId = safe(options.providerId || 'emlet-press-rom',
    'provider ID')
  const sections = new Map(manifest.sections.map(section => [
    section.artifact.id,
    section,
  ]))
  return async function read(artifact, readOptions = {}) {
    const section = sections.get(artifact?.id)
    if (!section || section.artifact.bytes !== artifact.bytes ||
        section.artifact.sha256 !== artifact.sha256) {
      throw new Error('ROM Loader bridge refused unknown artifact identity')
    }
    const handle = await options.loader.load('readRom', {
      authorize: options.authorize,
      download: options.download === true,
      modelKey: providerId + ':' + modelId(section),
      offline: options.offline === true,
      signal: readOptions.signal,
    })
    try {
      return await handle.invoke(undefined, { signal: readOptions.signal })
    } finally {
      await handle.release()
    }
  }
}

export {
  createLoaderRomProvider,
  createLoaderRomRead,
}
