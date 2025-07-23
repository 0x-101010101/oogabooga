type CacheConfig<K extends string> = Partial<{
  [key in K]: {
    ttl: number
  }
}>

interface CacheEntry<T> {
  data: T
  expiry: number
}

type ParamObject = Record<string, string | number | boolean>
type CompositeKey<K extends string> = {
  baseKey: K
  params?: ParamObject
}

export class CacheService<K extends string, V extends Record<K, unknown>> {
  private cache: Map<string, CacheEntry<V[K]>>
  private config: CacheConfig<K>
  private defaultTTL: number

  constructor(config: CacheConfig<K>, defaultTTL = 60 * 1000) {
    this.cache = new Map()
    this.config = config
    this.defaultTTL = defaultTTL
  }

  private generateCacheKey(key: CompositeKey<K>): string {
    if (!key.params || Object.keys(key.params).length === 0) {
      return key.baseKey
    }

    const sortedParams = Object.entries(key.params)
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
      .map(([k, v]) => `${k}:${v}`)
      .join('_')

    return `${key.baseKey}:${sortedParams}`
  }

  private getTTL(key: K): number {
    return this.config[key]?.ttl ?? this.defaultTTL
  }

  async get<TKey extends K>(
    key: CompositeKey<TKey>,
    fetchData: () => Promise<V[TKey]>,
  ): Promise<V[TKey]> {
    const cacheKey = this.generateCacheKey(key)
    const cached = this.cache.get(cacheKey)
    const now = Date.now()

    if (cached && cached.expiry > now) {
      return cached.data as V[TKey]
    }

    const data = await fetchData()
    const ttl = this.getTTL(key.baseKey)
    this.cache.set(cacheKey, {
      data,
      expiry: now + ttl,
    })

    return data
  }

  invalidate(key: CompositeKey<K>): void {
    const cacheKey = this.generateCacheKey(key)
    this.cache.delete(cacheKey)
  }

  invalidateByPrefix(keyPrefix: K): void {
    for (const key of this.cache.keys()) {
      if (key.startsWith(keyPrefix)) {
        this.cache.delete(key)
      }
    }
  }

  invalidateAll(): void {
    this.cache.clear()
  }
}
