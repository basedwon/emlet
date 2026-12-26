# @emlet/image

> **Visual embeddings built for the sovereign web.**

[![npm](https://img.shields.io/npm/v/@emlet/image?style=flat&logo=npm)](https://www.npmjs.com/package/@emlet/image)
[![Github](https://img.shields.io/badge/Github%20-%20?logo=github&color=%23383a40)](https://github.com/basedwon/emlet)

Encode images into normalized 256-dimensional vectors locally. Use them for image similarity or retrieval within a compatible embedding space. The package includes the encoder, projection head and WebAssembly runtime.

## Features

- Normalized 256-dimensional visual vectors
- Local WebAssembly inference with optional native Node.js backend
- Independent installation or lazy integration with the Emlet SDK
- Image similarity and retrieval without sending decoded pixels to an inference service
- Explicit model identity; cross-modal comparisons require a qualified compatible profile

The image model is not a caption generator or an object detector.

## Installation

```sh
npm install @emlet/image
```

## Embed decoded pixels

Run this example as an ES module on Node.js 20.3+. Replace the single pixel with your own RGB or RGBA buffer and its actual dimensions.

```js
import { openImage } from '@emlet/image'

const image = await openImage({ backend: 'wasm' })
try {
  const data = new Uint8Array([32, 64, 128, 255])
  const vector = await image.embed({ data, width: 1, height: 1 })
  console.log(vector.length) // 256
} finally {
  await image.dispose()
}
```

## Use with the Emlet SDK

Install `emlet` alongside this package. Open `Emlet.create({ image: { backend: 'wasm' } })`, then call `await session.image.embedPixels({ data, width, height })`. Dispose the session when finished. Text initialization alone does not initialize Image.

## Deployment

- The WASM path accepts decoded pixels without native dependencies. For native Node inference install `onnxruntime-node@1.21.0` explicitly. Decoding encoded images in Node requires `sharp@0.34.5`.
- For browser modules, map `@emlet/image` to `dist/browser.mjs` and preserve the complete runtime tree, including `assets/` and `internal/`. Resolve the browser exports of `@noble/hashes@1.8.0`. Serve WASM as `application/wasm`. Use WebCrypto and allow WebAssembly and dynamic function construction in your content security policy.
- When deploying a runtime ZIP, extract it before serving. A ZIP URL cannot be imported as JavaScript.

Check `dist/LICENSE`, `dist/THIRD-PARTY-NOTICES.md` and `dist/licenses/` for component attribution and model restrictions.


## About Emlet

Part of [Emlet](https://github.com/basedwon/emlet), an embedding engine built for the sovereign web. See the workspace for model choices and the SDK API.
