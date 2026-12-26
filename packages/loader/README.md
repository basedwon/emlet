# @emlet/loader

> **Model acquisition without surrendering control of the application.**

[![npm](https://img.shields.io/npm/v/@emlet/loader?style=flat&logo=npm)](https://www.npmjs.com/package/@emlet/loader)
[![Github](https://img.shields.io/badge/Github%20-%20?logo=github&color=%23383a40)](https://github.com/basedwon/emlet)

Verify model descriptors and manage application-owned model caches in Node.js or a browser. The Emlet SDK already contains the loader needed for ordinary inference. Install this package for direct access to the loading primitives.

## Features

- Explicit model descriptors, identifiers and revision pins
- Integrity-checked model packs and compatibility checks
- Application-owned Node and browser caches
- Local and explicitly authorized remote acquisition
- No inference model or weights bundled

## Installation

```sh
npm install @emlet/loader @emlet/text-xs
```

## Inspect a model before loading weights

The example uses Node.js 18+ and the XS descriptor. It reads metadata only.

```js
const { createHash } = require('node:crypto')
const { verifyPack, packIdentity } = require('@emlet/loader/packs')
const descriptor = require('@emlet/text-xs/pack.json')

async function main() {
  const pack = await verifyPack(descriptor, {
    platform: 'node',
    digest: bytes => createHash('sha256').update(bytes).digest('hex')
  })
  console.log(packIdentity(pack))
}

main().catch(console.error)
```

Pin a trusted model ID and revision with `selector` for application admission. The digest checks consistency. It cannot establish who supplied the descriptor.

## Host adapters

- Use `createNodeCache` from `@emlet/loader/node` with an absolute `root` and permitted `fileRoots` or `allowedOrigins`.
- Use `createBrowserCache` from `@emlet/loader/browser` with CacheStorage and WebCrypto in a secure context. Allow dynamic function construction for the runtime.
- `@emlet/loader/packs` provides `verifyPack` and `packIdentity`. `@emlet/loader/compatibility` exposes compatibility checks.

An external pack needs explicit approval even on cache reuse. A cold offline request cannot fetch missing data. Keep model bytes unchanged on the host and support byte ranges for indexed ROMs. No model weights are included in Loader.


## About Emlet

Part of [Emlet](https://github.com/basedwon/emlet), an embedding engine built for the sovereign web. See the workspace for model choices and the SDK API.

## License

Original code: [Emlet License v1.0](dist/LICENSE). Third-party material retains its individual terms; see the distribution notices in dist.
