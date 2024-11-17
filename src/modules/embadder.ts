import type { FeatureExtractionPipeline } from '@xenova/transformers'
import type { Cache } from './cache'
import * as crypto from 'crypto'

import { pipeline } from '@xenova/transformers'
import AppConfig from '../AppConfig'
import { FileCache, MemoryCache, MultiLevelCache } from './cache'

export class EmbeddingGenerator {
  // eslint-disable-next-line no-use-before-define
  private static instance: EmbeddingGenerator
  private featureExtractor: FeatureExtractionPipeline | null = null
  private cache: Cache<number[]>

  private constructor() {
    // Create multi-level cache
    this.cache = new MultiLevelCache([
      new MemoryCache<number[]>(), // Memory cache as the first level
      new FileCache<number[]>('./cache/embeddings'), // File cache as the second level
    ])
  }

  static getInstance(): EmbeddingGenerator {
    if (!EmbeddingGenerator.instance)
      EmbeddingGenerator.instance = new EmbeddingGenerator()
    return EmbeddingGenerator.instance
  }

  private async getFeatureExtractor(): Promise<FeatureExtractionPipeline> {
    if (!this.featureExtractor) {
      this.featureExtractor = await pipeline(
        'feature-extraction',
        AppConfig.instance.EMBEDDING_MODEL,
      )
    }
    return this.featureExtractor
  }

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const cacheKey = `embedding:${crypto
        .createHash('md5')
        .update(text)
        .digest('hex')}`

      // Try to get embedding from cache
      const cachedEmbedding = await this.cache.get(cacheKey)
      if (cachedEmbedding)
        return cachedEmbedding

      const featureExtractor = await this.getFeatureExtractor()
      const embeddings = await featureExtractor(text)
      console.log(embeddings.data.length)

      // if (!Array.isArray(embeddings.data))
      //   throw new Error('Invalid embedding structure')

      const sentenceEmbedding = new Float32Array(AppConfig.instance.VECTOR_DIM)
      const tokenCount = embeddings.data.length

      // Pooling strategy: average
      for (let i = 0; i < tokenCount; i++) {
        const tokenEmbedding = embeddings.data[i]
        for (let j = 0; j < AppConfig.instance.VECTOR_DIM; j++)
          sentenceEmbedding[j] += tokenEmbedding[j] / tokenCount
      }

      const result = Array.from(sentenceEmbedding)
      await this.cache.set(cacheKey, result, 86400)
      return result
    }
    catch (error) {
      console.error('Error generating embedding:', error)
      throw error
    }
  }
}
