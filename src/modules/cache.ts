import * as crypto from 'crypto'
// cache.ts
import * as fs from 'fs/promises'
import * as path from 'path'

// Cache interface
export interface Cache<T> {
  get(key: string): Promise<T | null>
  set(key: string, value: T, ttl?: number): Promise<void>
  has(key: string): Promise<boolean>
  delete(key: string): Promise<void>
  clear(): Promise<void>
}

// Cache item interface
interface CacheItem<T> {
  value: T
  expireAt?: number
}

// In-memory cache implementation
export class MemoryCache<T> implements Cache<T> {
  private cache: Map<string, CacheItem<T>> = new Map()

  async get(key: string): Promise<T | null> {
    const item = this.cache.get(key)
    if (!item)
      return null

    if (item.expireAt && item.expireAt < Date.now()) {
      this.cache.delete(key)
      return null
    }

    return item.value
  }

  async set(key: string, value: T, ttl?: number): Promise<void> {
    const expireAt = ttl ? Date.now() + ttl * 1000 : undefined
    this.cache.set(key, { value, expireAt })
  }

  async has(key: string): Promise<boolean> {
    return this.cache.has(key)
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key)
  }

  async clear(): Promise<void> {
    this.cache.clear()
  }
}

// File cache implementation
export class FileCache<T> implements Cache<T> {
  private cacheDir: string

  constructor(cacheDir: string) {
    this.cacheDir = cacheDir
  }

  private getFilePath(key: string): string {
    const hash = crypto.createHash('md5').update(key).digest('hex')
    return path.join(this.cacheDir, `${hash}.json`)
  }

  async get(key: string): Promise<T | null> {
    try {
      const filePath = this.getFilePath(key)
      const data = await fs.readFile(filePath, 'utf-8')
      const item: CacheItem<T> = JSON.parse(data)

      if (item.expireAt && item.expireAt < Date.now()) {
        await this.delete(key)
        return null
      }

      return item.value
    }
    catch {
      return null
    }
  }

  async set(key: string, value: T, ttl?: number): Promise<void> {
    const filePath = this.getFilePath(key)
    const expireAt = ttl ? Date.now() + ttl * 1000 : undefined
    const item: CacheItem<T> = { value, expireAt }
    await fs.mkdir(this.cacheDir, { recursive: true })
    await fs.writeFile(filePath, JSON.stringify(item))
  }

  async has(key: string): Promise<boolean> {
    try {
      const filePath = this.getFilePath(key)
      await fs.access(filePath)
      return true
    }
    catch {
      return false
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const filePath = this.getFilePath(key)
      await fs.unlink(filePath)
    }
    catch {}
  }

  async clear(): Promise<void> {
    try {
      const files = await fs.readdir(this.cacheDir)
      await Promise.all(
        files.map(file => fs.unlink(path.join(this.cacheDir, file))),
      )
    }
    catch {}
  }
}

// Multi-level cache implementation
export class MultiLevelCache<T> implements Cache<T> {
  constructor(private caches: Cache<T>[]) {}

  async get(key: string): Promise<T | null> {
    for (const cache of this.caches) {
      const value = await cache.get(key)
      if (value !== null) {
        // Backfill data to higher-level caches
        for (let i = 0; i < this.caches.indexOf(cache); i++)
          await this.caches[i].set(key, value)

        return value
      }
    }
    return null
  }

  async set(key: string, value: T, ttl?: number): Promise<void> {
    await Promise.all(this.caches.map(cache => cache.set(key, value, ttl)))
  }

  async has(key: string): Promise<boolean> {
    for (const cache of this.caches) {
      if (await cache.has(key))
        return true
    }
    return false
  }

  async delete(key: string): Promise<void> {
    await Promise.all(this.caches.map(cache => cache.delete(key)))
  }

  async clear(): Promise<void> {
    await Promise.all(this.caches.map(cache => cache.clear()))
  }
}
