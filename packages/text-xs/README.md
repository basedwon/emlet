# @emlet/text-xs

> **Small enough to disappear into an application.**

[![npm](https://img.shields.io/npm/v/@emlet/text-xs?style=flat&logo=npm)](https://www.npmjs.com/package/@emlet/text-xs)
[![Github](https://img.shields.io/badge/Github%20-%20?logo=github&color=%23383a40)](https://github.com/basedwon/emlet)

The default 256-dimensional English model for Emlet. Installing the SDK brings XS automatically. Use this package directly when inspecting the model descriptor or serving the model files separately.

## Features

- 256-dimensional English text embeddings
- Approximately 1.25 MB model ROM
- Default model of the Emlet SDK, with no additional download after installation
- Shared vocabulary, deterministic local encoding and compact semantic retrieval

## Installation

```sh
npm install emlet
```

## Embed a passage

Use Node.js 20.3+ and a matching Emlet SDK. The SDK provides the engine, vocabulary and loader. This package contains the model bytes and descriptor.

```js
const { Emlet } = require('emlet')
const model = require('@emlet/text-xs')

async function main() {
  const session = await Emlet.create({
    size: 'xs', offline: true,
    model: { id: model.id, revision: model.revision }
  })
  try {
    const vector = session.text.embed('rain over the harbor')
    console.log(vector.length) // 256
  } finally {
    await session.dispose()
  }
}

main().catch(console.error)
```

## Model files

- `@emlet/text-xs/pack.json` contains the revision, model identity and compatibility fields.
- `require.resolve('@emlet/text-xs/model.rom')` locates the 1,248,531-byte model on Node.
- For browser modules, map `@emlet/text-xs` to this package's `dist/model.mjs`. Serve `dist/models/xs.rom` and `dist/pack.json` at their original relative paths alongside the module. Keep the SDK and XS mappings available.

The SDK checks the revision and model bytes before use. Inspect `session.text.describe()` before comparing stored vectors. The XS fitted classifier bank is included with the separate Dictem package.

See `dist/LICENSE` and `dist/THIRD-PARTY-NOTICES.md` for usage and distribution terms.


## About Emlet

Part of [Emlet](https://github.com/basedwon/emlet), an embedding engine built for the sovereign web. See the workspace for model choices and the SDK API.
