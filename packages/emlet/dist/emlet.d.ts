export interface Pixels {
  data: Uint8Array | Uint8ClampedArray
  width: number
  height: number
}
export type ImageInput = string | ArrayBuffer | Uint8Array | Blob | Pixels
export type ImageBackend = 'native' | 'wasm'
export interface ImageOptions {
  /** Node defaults to native. Browser supports only WASM. No fallback. */
  backend?: ImageBackend
  /** Exact installed Image pack; independent of the selected Text space. */
  model?: ModelSelector
}
export interface ImageQuery {
  /** Cooperative; cancelling one waiter does not cancel shared acquisition. */
  signal?: AbortSignal
}
export interface ImageQueryAlignment {
  readonly schema: string
  readonly embeddingSpace: string
  readonly teacherIdentitySha256: string
  readonly validationReceiptSha256: string
}
export interface ImageIdentity {
  readonly modelId: string
  readonly dimensions: 256
  readonly embeddingSpace: string
  readonly queryAlignment: ImageQueryAlignment | null
  readonly backend: ImageBackend
  readonly pack?: PackIdentity
}
export type TextSize = 'xs' | 'md' | 'lg'
export interface ModelSelector {
  id: string
  /** Immutable canonical-envelope SHA256, not a floating size/version. */
  revision: string
  spaceId?: string
  role?: 'query' | 'visual'
  dimensions?: number
}
export interface PackIdentity extends ModelSelector {
  readonly family: 'text' | 'image'
  readonly runtimeId: string
}
export interface ModelPack {
  readonly schema: 'emlet/model-pack/v1'
  readonly family: 'text' | 'image'
  readonly revision: string
  readonly runtime: Readonly<{ id: string; [key: string]: unknown }>
  readonly model: Readonly<Record<string, unknown>>
  readonly license: Readonly<{
    id: string
    url: string
    redistribution: 'not-granted'
  }>
  readonly provenance: Readonly<Record<string, unknown>>
  readonly platforms: readonly ('node' | 'browser')[]
}
export interface TextPack extends ModelPack {
  readonly family: 'text'
  readonly model: Readonly<{
    id: string
    size: TextSize
    dimensions: 256 | 768
    storedDimensions: 256 | 768
    spaceId: string
    role: 'query'
    [key: string]: unknown
  }>
}
export interface PackCatalog {
  readonly xs: TextPack
  readonly md: TextPack
  readonly lg: TextPack
  readonly image: ModelPack
}
export interface PackApproval {
  readonly phase: 'descriptor' | 'artifact'
  readonly pack: ModelPack
  readonly baseURL: string
  readonly artifactURL?: string
  readonly model?: unknown
  readonly artifact?: unknown
  readonly capability?: string
}
export interface ModelIdentity {
  modelId: string
  encoderId: string
  size: TextSize
  dimensions: 256 | 768
  storedDimensions: 256 | 768
  spaceId: string
  normalization: 'l2-v1'
  role: 'query'
  parametersId: string
  algorithm: string
  sourceModelId: string
  readonly pack?: PackIdentity
}
export interface VocabularyIdentity {
  readonly id: string
  readonly words: number
  readonly rows: number
  readonly sourceModelId: string
  readonly sourceWordsSha256: string
}
export interface VocabularyRow {
  readonly row: number
  readonly text: string
  readonly romIndex: number
  readonly split: 'train' | 'validation' | 'test'
  readonly stop: boolean
}
/** Exact Text row binding; Dictem joins spelling and romIndex, never ordinal. */
export interface TextVocabulary {
  describe(): VocabularyIdentity
  row(row: number): VocabularyRow
  find(text: string, romIndex?: number): readonly VocabularyRow[]
}
export interface NearestWord {
  readonly row: number
  readonly romIndex: number
  readonly score: number
}
export interface NearestWordOptions {
  limit?: number
  /** Optional unique model rows; avoids scanning unrelated candidates. */
  candidates?: readonly number[]
  signal?: AbortSignal
}
export interface TextQuery {
  role?: 'query'
  allowPartial?: boolean
}
export interface Coverage {
  input: number
  known: number
  exact: number
  synthesized: number
  partial: number
  unsupported: number
  status: 'exact' | 'synthesized' | 'partial' | 'unsupported'
  exactTokens: string[]
  synthesizedTokens: string[]
  partialTokens: string[]
  unknown: string[]
  warnings: string[]
}
export interface TextResult extends ModelIdentity {
  vector: number[]
  coverage: Coverage
  tokens: Record<string, unknown>[]
}
export interface StorageStats {
  rows: number
  dimensions: number
  compressedBytes: number
  cacheCapacity: number
  cacheEntries: number
  cacheBytes: number
  hits: number
  misses: number
  reconstructionMilliseconds: number
  /** Direct scan decodes; these rows never enter the requested-row cache. */
  scanRows: number
  scanMilliseconds: number
}
/** Advanced embedding-host/transport injection; ordinary callers omit this. */
export interface ModelCache {
  digest(bytes: Uint8Array): Promise<string>
  get(model: object, artifact: object): Promise<Uint8Array | null>
  put(model: object, artifact: object, bytes: Uint8Array): Promise<void>
  remove(model: object, artifact: object): Promise<void>
  download(model: object, artifact: object,
    options: {signal: AbortSignal}): Promise<Uint8Array>
}
export interface EmletOptions {
  size?: TextSize
  offline?: boolean
  signal?: AbortSignal
  cache?: ModelCache
  model?: ModelSelector
  /** External Text data only; runtime is always the compatible installed engine. */
  pack?: { descriptor: ModelPack; baseURL: string }
  /** Required for every external open, including ready/cached/offline reuse. */
  authorize?: (request: PackApproval) => boolean | Promise<boolean>
  /** External acquisition defaults false; installed behavior is preserved. */
  download?: boolean
  /** First-class Image family, acquired only on first Image operation. */
  image?: ImageOptions
}
export declare class Emlet {
  private constructor()
  /** XS is installed by default. MD/LG and Image are optional packages. */
  static create(options?: EmletOptions): Promise<Emlet>
  /** Metadata only: no model bytes, Image package or inference acquisition. */
  static packs(): Promise<PackCatalog>
  static vocabulary(): Promise<TextVocabulary>
  readonly text: {
    /** Synchronous after create(); strict partial/unsupported inputs throw. */
    embed(text: string, options?: TextQuery): number[]
    encode(text: string, options?: TextQuery): TextResult
    /** Catalog is loaded once and binds rows by spelling plus romIndex. */
    vocabulary(): TextVocabulary
    /** Exact selected-representation cosine scan; asynchronous/cancellable. */
    nearest(vector: readonly number[] | Float32Array | Float64Array,
      options?: NearestWordOptions): Promise<readonly NearestWord[]>
    describe(): ModelIdentity
    storageStats(): StorageStats
    /** This shared model session's measured open, not each handle's latency. */
    initializationStats(): {
      engineReadyMs: number
      enginePress: Record<string, number>
      modelPress: Record<string, number>
      runtimeOpenMs: number
      providerOpenMs: number
    }
  }
  readonly image: {
    /** Lazy Image256; encoded inputs retain host decoder requirements. */
    embed(input: ImageInput, options?: ImageQuery): Promise<Float32Array>
    /** Decoded RGB/RGBA inference; Node-WASM requires neither native ORT nor Sharp. */
    embedPixels(input: Pixels, options?: ImageQuery): Promise<Float32Array>
    /** Lazy asynchronous snapshot; dimensions alone never establish alignment. */
    describe(options?: ImageQuery): Promise<ImageIdentity>
  }
  /** Idempotent; drains pending Image work and releases this Text handle only. */
  dispose(): Promise<void>
}
