# Emlet

> **An embedding engine built for the sovereign web.**

[![npm](https://img.shields.io/npm/v/emlet?style=flat&logo=npm)](https://www.npmjs.com/package/emlet)
[![license](https://img.shields.io/npm/l/emlet)](https://github.com/basedwon/emlet/blob/master/LICENSE)
[![downloads](https://img.shields.io/npm/dw/emlet)](https://www.npmjs.com/package/emlet)

[![Gitlab](https://img.shields.io/badge/Gitlab%20-%20?logo=gitlab&color=%23383a40)](https://gitlab.com/basedwon/emlet)
[![Github](https://img.shields.io/badge/Github%20-%20?logo=github&color=%23383a40)](https://github.com/basedwon/emlet)
[![Twitter](https://img.shields.io/badge/@basdwon%20-%20?logo=twitter&color=%23383a40)](https://twitter.com/basdwon)
[![Discord](https://img.shields.io/badge/Basedwon%20-%20?logo=discord&color=%23383a40)](https://discordapp.com/users/basedwon)

Emlet is a compact semantic embedding engine built for local-first applications. Turn text into vectors, compare meanings, rank documents, find nearby words, or work with images — on your own machine, without a cloud inference service.

The default English text engine is small enough to ship with an application: approximately **1.73 MB packed**, including the SDK, vocabulary, loader and XS model. Add independent MD, LG or Image packages when you need them. Once the selected model is installed, inference requires no remote API.

## Features

- Compact, local-first semantic embeddings
- Deterministic inference with out-of-vocabulary synthesis
- 65,028 shared vocabulary rows
- 256D XS and 768D MD/LG text model choices
- Optional 256D visual embeddings in the browser and Node.js
- Independent, versioned model packs with integrity verification
- CommonJS, ES modules, TypeScript declarations and browser support
- No GPU, no cloud API required for local inference
- Self-extracting protected JavaScript runtime
- A digital familiar for the sovereign web

## Installation

```sh
npm install emlet
```

Node.js 20.3 or later. The default XS model installs automatically; the other models are opt-in.

## Importing

```js
// CommonJS
const { Emlet } = require('emlet')
```

```js
// ESM
import { Emlet } from 'emlet'
```

## Basic usage

```js
const { Emlet } = require('emlet')

async function main() {
  const session = await Emlet.create({ offline: true })
  try {
    const vector = session.text.embed('a sailboat crossing the bay')
    console.log(vector.length) // 256
  } finally {
    await session.dispose()
  }
}

main().catch(console.error)
```

## Compare two passages

Use Node.js 20.3+ with CommonJS or `import { Emlet } from 'emlet'`.

```js
const { Emlet } = require('emlet')

async function main() {
  const session = await Emlet.create({ offline: true })
  try {
    const a = session.text.embed('hiking on a mountain trail')
    const b = session.text.embed('walking up a hill')
    const cosine = a.reduce((sum, value, i) => sum + value * b[i], 0)
    console.log(a.length, cosine)
  } finally {
    await session.dispose()
  }
}

main().catch(console.error)
```

The vectors are L2-normalized. Compare outputs from compatible models and roles. Equal dimensions alone do not establish compatibility. Keep the identity from `session.text.describe()` with a saved index.

## Choose a model

| Package | Dimensions | Packed size | Role |
| --- | ---: | ---: | --- |
| [emlet](https://github.com/basedwon/emlet/blob/master/packages/emlet/README.md) | — | 0.52 MB | SDK, loader and shared vocabulary |
| [@emlet/text-xs](https://github.com/basedwon/emlet/blob/master/packages/text-xs/README.md) | 256 | 1.21 MB | Default small model |
| [@emlet/text-md](https://github.com/basedwon/emlet/blob/master/packages/text-md/README.md) | 768 | 16.13 MB | Compressed higher-dimensional model |
| [@emlet/text-lg](https://github.com/basedwon/emlet/blob/master/packages/text-lg/README.md) | 768 | 35.15 MB | Larger model |
| [@emlet/image](https://github.com/basedwon/emlet/blob/master/packages/image/README.md) | 256 | 8.21 MB | Independent visual encoder |
| [@emlet/loader](https://github.com/basedwon/emlet/blob/master/packages/loader/README.md) | — | 0.09 MB | Direct loader and cache API |

Sizes are rounded measurements of the qualified package contents before final documentation changes, not memory requirements.

```sh
npm install emlet @emlet/text-md
```

Open `Emlet.create({ size: 'md', offline: true })` and use the same embedding API. Choose `lg` with the LG package. Image is independent; install `@emlet/image` and enable `image: { backend: 'wasm' }` when opening a session. Text alone does not initialize Image.

Models have explicit identities and dimensions. Matching dimensions are not enough to compare vectors safely. Keep the embedding identity with every stored index.

## API surface

- `text.embed(text)` returns a vector synchronously after initialization.
- `text.encode(text)` includes the vector, coverage and model identity.
- `text.vocabulary().find(word)` locates matching vocabulary rows.
- `await text.nearest(vector, { limit: 5 })` scores rows by cosine similarity. Supply `candidates` with row numbers to restrict the search, or `signal` to cancel a long scan. Full MD scans can be slow.
- Use the separate `dictem` package for definitions, sense records and fitted classifiers.

## Dictem

Emlet maps text into vectors. Dictem is its separate symbolic counterpart: look up words, senses and assessments, search for nearby vocabulary entries from a vector, and add local topic classifiers. It is not required by Emlet. Install `dictem` separately when needed.

## Deployment and model acquisition

Installed packages support offline use. For separately hosted models, select the exact descriptor, base URL and compatible model revision, configure an application-owned cache and explicitly authorize acquisition. The runtime never silently downloads or substitutes another model. See `await Emlet.packs()` for the installed catalog.

This repository contains the package definitions. The distributed npm archives include the protected runtime, public adapters, declarations, notices and necessary model data; the private CodePress producer and training corpus are not included.

## Independent model downloads

The individual npm packages include their model bytes for offline use. The same verified model files are also prepared as GitHub release assets, without adding large weights to Git history.

For an application-managed model directory, download the selected release assets, then run the supplied integrity-checking mount helper:

```sh
gh release download v0.2.0 --repo basedwon/emlet --dir ./emlet-assets
node ./emlet-assets/mount-release.cjs ./emlet-assets/release-assets.json ./models
```

The helper verifies the exact SHA-256 and byte length of every file before mounting the Text packs under `models/text/<revision>/`. It extracts the verified Image runtime ZIP into its revision-specific folder using `unzip`. Serve these directories using your own authorized local or HTTPS origin; GitHub's flat release URLs are not a browser model host. Existing files are never overwritten with different bytes. These commands refer to the planned release tag and become usable when the release is published.

## Browser applications

Use native ES modules over HTTPS or localhost. Keep each package's `dist/` tree intact. For a minimal deployment, copy the SDK's `dist/` to `/emlet/` and the XS package's `dist/` to `/xs/`. Add this import map before your module.

```html
<script type="importmap">
{
  "imports": {
    "emlet": "/emlet/browser.mjs",
    "@emlet/text-xs": "/xs/model.mjs"
  }
}
</script>
<script type="module">
  import { Emlet } from 'emlet'
  const session = await Emlet.create()
  try {
    console.log(session.text.embed('the coastal trail').length)
  } finally {
    await session.dispose()
  }
</script>
```

Map each additional text package to its own `model.mjs`. Preserve the sibling ROM, descriptor and runtime paths. Serve JavaScript modules with a JavaScript MIME type and ROMs as unmodified binary data. WebCrypto and dynamic function construction are required. A policy blocking `Function` prevents startup. Browser offline operation also requires the application to make its module and data files available offline.

## Migrating from 0.1.x

Use the named `Emlet` export and await `Emlet.create()` once. Replace `emlet.embed(text)` with `session.text.embed(text)`. Choose a model size in place of the old dimension constructor. Dispose sessions when finished. The successor uses modules instead of the previous script-tag globals. Rebuild stored indexes when the model or embedding space changes.

## Donations

If Emlet sparks something useful in your work, consider sending some coin to support further development.

**Bitcoin (BTC):**
```
1JUb1yNFH6wjGekRUW6Dfgyg4J4h6wKKdF
```

**Monero (XMR):**
```
46uV2fMZT3EWkBrGUgszJCcbqFqEvqrB4bZBJwsbx7yA8e2WBakXzJSUK8aqT4GoqERzbg4oKT2SiPeCgjzVH6VpSQ5y7KQ
```

## License

**Emlet License v1.0 (based on Apache 2.0)**
Use is permitted with attribution. Redistribution, rebranding, resale, and reverse engineering are prohibited without written permission.

See [Emlet license](dist/LICENSE) for full terms.
Contact: `basedwon@tuta.com` for commercial or licensing inquiries.

See `dist/THIRD-PARTY-NOTICES.md` for model and component terms.
