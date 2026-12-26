// dist/installed.mjs

// Optional models resolve only when selected. Explicit pack and cache
// requests continue through the Loader's existing admission path.
async function installed(size, expected, read, digest) {
  const name = '@emlet/text-' + size
  let entry
  try {
    entry = size === 'xs' ? await import('@emlet/text-xs') :
      await import(/* @vite-ignore */ name)
  } catch (error) {
    if (!['ERR_MODULE_NOT_FOUND', 'MODULE_NOT_FOUND'].includes(error.code) &&
        !(error instanceof TypeError && error.message.includes(name))) throw error
    throw Object.assign(Error('Install ' + name + ' to use ' + size.toUpperCase()),
      { code: 'ERR_EMLET_MODEL_UNAVAILABLE', cause: error })
  }
  if (entry.revision !== expected.revision || entry.id !== expected.id ||
      entry.size !== size) {
    throw Object.assign(Error('Incompatible ' + name + ' model revision'),
      { code: 'INCOMPATIBLE_PACK' })
  }
  const data = await read(new URL('models/' + size + '.rom', entry.baseURL),
    expected.bytes)
  if (data.length !== expected.bytes || await digest(data) !== expected.sha256) {
    throw Object.assign(Error('Invalid ' + name + ' model bytes'),
      { code: 'INTEGRITY' })
  }
  return data
}

export function packageHost(host, catalog) {
  const { cache, read, sha256, root } = host
  return { ...host,
    read(file, maximum) {
      if (file !== 'models/xs.rom') return read(file, maximum)
      return installed('xs', catalog.xs, read, sha256)
    },
    cache(distribution) {
      const storage = cache(distribution)
      return { ...storage,
        get(model, artifact) {
          for (const size of ['md', 'lg']) {
            if (artifact.url !== new URL('models/' + size + '.rom', root).href ||
                model.revision !== catalog[size].revision) continue
            return installed(size, catalog[size], read, sha256)
          }
          return storage.get(model, artifact)
        },
      }
    },
  }
}
