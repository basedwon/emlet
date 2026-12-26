# @emlet/text-lg

> **A larger local model for higher-capacity text embeddings.**

[![npm](https://img.shields.io/npm/v/@emlet/text-lg?style=flat&logo=npm)](https://www.npmjs.com/package/@emlet/text-lg)
[![Github](https://img.shields.io/badge/Github%20-%20?logo=github&color=%23383a40)](https://github.com/basedwon/emlet)

Emlet’s larger 768-dimensional English model. Choose this tier when you can allocate about 51 MB for the ROM. The entire model remains local after installation.

## Features

- 768-dimensional English text embeddings
- Approximately 51 MB model ROM, installed or served independently
- Shared vocabulary and model identity
- Local inference with no remote API required after installation

## Installation

```sh
npm install emlet @emlet/text-lg
```

## Embed a passage

Use Node.js 20.3+ and a matching Emlet SDK. The SDK provides the engine, vocabulary and loader. This package contains the model bytes and descriptor.

```js
const { Emlet } = require('emlet')
const model = require('@emlet/text-lg')

async function main() {
  const session = await Emlet.create({
    size: 'lg', offline: true,
    model: { id: model.id, revision: model.revision }
  })
  try {
    const vector = session.text.embed('rain over the harbor')
    console.log(vector.length) // 768
  } finally {
    await session.dispose()
  }
}

main().catch(console.error)
```

## Model files

- `@emlet/text-lg/pack.json` contains the revision, model identity and compatibility fields.
- `require.resolve('@emlet/text-lg/model.rom')` locates the 51,143,185-byte model on Node.
- For browser modules, map `@emlet/text-lg` to this package's `dist/model.mjs`. Serve `dist/models/lg.rom` and `dist/pack.json` at their original relative paths alongside the module. Keep the SDK and XS mappings available.

The SDK checks the revision and model bytes before use. Inspect `session.text.describe()` before comparing stored vectors. The fitted Dictem classifiers for this tier require the separate `classifiers-lg.rom` bank.

See `dist/LICENSE` and `dist/THIRD-PARTY-NOTICES.md` for usage and distribution terms.


## About Emlet

Part of [Emlet](https://github.com/basedwon/emlet), an embedding engine built for the sovereign web. See the workspace for model choices and the SDK API.
