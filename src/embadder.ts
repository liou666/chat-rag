import type { FeatureExtractionPipeline } from '@xenova/transformers'
import { pipeline } from '@xenova/transformers'

import AppConfig from './AppConfig'

export class EmbeddingGenerator {
  // eslint-disable-next-line no-use-before-define
  private static instance: EmbeddingGenerator
  private featureExtractor: FeatureExtractionPipeline | null = null

  private constructor() {}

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
      const featureExtractor = await this.getFeatureExtractor()
      const embeddings = await featureExtractor(text)
      console.log(embeddings.data.length)

      // if (!Array.isArray(embeddings.data))
      //   throw new Error('Invalid embedding structure')

      const sentenceEmbedding = new Float32Array(AppConfig.instance.VECTOR_DIM)
      const tokenCount = embeddings.data.length

      // pooling strategy: average
      for (let i = 0; i < tokenCount; i++) {
        const tokenEmbedding = embeddings.data[i]
        for (let j = 0; j < AppConfig.instance.VECTOR_DIM; j++)
          sentenceEmbedding[j] += tokenEmbedding[j] / tokenCount
      }

      return Array.from(sentenceEmbedding)
    }
    catch (error) {
      console.error('Error generating embedding:', error)
      throw error
    }
  }
}
