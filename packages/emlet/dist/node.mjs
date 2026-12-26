
import { open } from 'node:fs/promises'
import { createHash, webcrypto } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import loader from './internal/loader/node.js'
import { createEmlet } from './session.mjs'
import { createRuntime, assetOrigins } from './runtime.mjs'

const root = new URL('./', import.meta.url)
async function read(file, maximum) {
  if (!Number.isSafeInteger(maximum) || maximum < 1 || maximum > 128 * 1024 ** 2) {
    throw Error('Invalid Emlet asset bound')
  }
  const handle = await open(new URL(file, root), 'r')
  try {
    const stat = await handle.stat()
    if (!stat.isFile() || stat.size > maximum) throw Error('Oversized Emlet asset')
    const bytes = Buffer.alloc(stat.size)
    let offset = 0
    while (offset < bytes.length) {
      const result = await handle.read(bytes, offset, bytes.length - offset, offset)
      if (!result.bytesRead) throw Error('Truncated Emlet asset')
      offset += result.bytesRead
    }
    if ((await handle.stat()).size !== stat.size) throw Error('Emlet asset changed')
    return bytes
  } finally { await handle.close() }
}
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
import { packageHost } from './installed.mjs'
const catalog = {"xs":{"id":"emlet/text-family/v1/547b572c581422b2180609c0f7ca67aaf9dd664e9390542f9569a43c7c16bdec","revision":"ba2e791450e74a52df29b22e69edc2290cbaec125fd5b9e47307af3d4964c996","bytes":1248531,"sha256":"e332ea4a42ac23271b12bd867497781edd0111c1bd0696f9d36508177a016a07"},"md":{"id":"emlet/text-family/v1/6b28ecb08258665ab291da1f27a557b9c01dd9a9a36e906f7446cda2c5d2c05c","revision":"dded08ea59c46d3a6adcdf425d57b1c85e9d1dc803bbf4ada419e269b66b5860","bytes":18645230,"sha256":"043e55e157c57828d5999739176907cf703a61a3f4423b038222c6464a120e36"},"lg":{"id":"emlet/text-family/v1/fdb28bfdd98fc526bfbf19706a3b53606ab391a625a47457ba41a2aab7f6f297","revision":"7e7b585ea4d65262f482fae87c6a28d76520059df7e7975415a9ada528e1fc6e","bytes":51143185,"sha256":"bff53fba643e4e707221b68a86e424baf5f314dc04909cfe25eab848a2ccf13a"}}
const openModels = createRuntime(packageHost({ root, read, sha256, platform: 'node',
  subtle: webcrypto.subtle,
  cache: distribution => loader.createNodeCache({
    fileRoots: [fileURLToPath(new URL('models/', root))],
    allowedOrigins: assetOrigins(distribution, root),
  }),
  async openImage (options) {
    const adapter = await import('./image-node.mjs')
    return adapter.openImage(options)
  } }, catalog))

export const Emlet = createEmlet(openModels)
