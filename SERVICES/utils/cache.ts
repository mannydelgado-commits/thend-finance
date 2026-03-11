import { LRUCache } from 'lru-cache'

interface CacheEntry<T> {
  data: T
  timestamp: number
}

const CACHE_TTL = 5 * 60 * 1000 // 5 minutes default

// In-memory LRU cache
const memoryCache = new LRUCache<string, CacheEntry<any>>({
  max: 500,
  ttl: CACHE_TTL,
})

export function getFromCache<T>(key: string): T | null {
  const entry = memoryCache.get(key)
  if (!entry) return null
  
  // Check if expired
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    memoryCache.delete(key)
    return null
  }
  
  return entry.data as T
}

export function setCache<T>(key: string, data: T): void {
  memoryCache.set(key, {
    data,
    timestamp: Date.now(),
  })
}

export function clearCache(key?: string): void {
  if (key) {
    memoryCache.delete(key)
  } else {
    memoryCache.clear()
  }
}

export function getCacheStats() {
  return {
    size: memoryCache.size,
    ttl: CACHE_TTL,
  }
}

// Cached fetch wrapper
export async function cachedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  forceRefresh: boolean = false
): Promise<T> {
  if (!forceRefresh) {
    const cached = getFromCache<T>(key)
    if (cached) return cached
  }
  
  const data = await fetcher()
  setCache(key, data)
  return data
}
