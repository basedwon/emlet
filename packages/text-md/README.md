# @emlet/text-md

> **Higher-dimensional semantics in a compressed model pack.**

[![npm](https://img.shields.io/npm/v/@emlet/text-md?style=flat&logo=npm)](https://www.npmjs.com/package/@emlet/text-md)
[![Github](https://img.shields.io/badge/Github%20-%20?logo=github&color=%23383a40)](https://github.com/basedwon/emlet)

The smaller of Emlet’s two 768-dimensional English models. Its compressed representation reduces storage, with extra reconstruction work during a full nearest-word search.

## Features

- 768-dimensional English text embeddings
- Independent model package; the XS installation remains small
- Compressed storage with explicit reconstruction
- Shared vocabulary and model identity; slower exhaustive nearest-word scans than XS or LG in the measured candidate

## Installation

```sh
npm install emlet @emlet/text-md
```

## Embed a passage

Use Node.js 20.3+ and a matching Emlet SDK. The SDK provides the engine, vocabulary and loader. This package contains the model bytes and descriptor.

```js
const { Emlet } = require('emlet')
const model = require('@emlet/text-md')

async function main() {
  const session = await Emlet.create({
    size: 'md', offline: true,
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

- `@emlet/text-md/pack.json` contains the revision, model identity and compatibility fields.
- `require.resolve('@emlet/text-md/model.rom')` locates the 18,645,230-byte model on Node.
- For browser modules, map `@emlet/text-md` to this package's `dist/model.mjs`. Serve `dist/models/md.rom` and `dist/pack.json` at their original relative paths alongside the module. Keep the SDK and XS mappings available.

The SDK checks the revision and model bytes before use. Inspect `session.text.describe()` before comparing stored vectors. The fitted Dictem classifiers for this tier require the separate `classifiers-md.rom` bank.

See `dist/LICENSE` and `dist/THIRD-PARTY-NOTICES.md` for usage and distribution terms.


## About Emlet

Part of [Emlet](https://github.com/basedwon/emlet), an embedding engine built for the sovereign web. See the workspace for model choices and the SDK API.
