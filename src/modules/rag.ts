import { DatabaseManager } from '../db'
import { AIResponseGenerator } from './ai'
import { EmbeddingGenerator } from './embadder'
import { PDFProcessor } from './pdf'

export class RAGApplication {
  private dbManager: DatabaseManager
  private pdfProcessor: PDFProcessor
  private embeddingGenerator: EmbeddingGenerator
  private aiGenerator: AIResponseGenerator

  constructor() {
    this.dbManager = new DatabaseManager()
    this.pdfProcessor = new PDFProcessor()
    this.embeddingGenerator = EmbeddingGenerator.getInstance()
    this.aiGenerator = new AIResponseGenerator()
  }

  async initialize(): Promise<void> {
    await this.dbManager.initialize()
  }

  async processPDF(pdfPath: string): Promise<void> {
    const chunks = await this.pdfProcessor.extractTextChunks(pdfPath)
    const chunkEmbeddings = await Promise.all(
      chunks.map(async (chunk, index) => ({
        id: Date.now() + index,
        content: chunk,
        vector: await this.embeddingGenerator.generateEmbedding(chunk),
      })),
    )
    await this.dbManager.addVectors(chunkEmbeddings)
  }

  async query(queryText: string, userQuestion: string): Promise<string> {
    const embedding = await this.embeddingGenerator.generateEmbedding(queryText)
    const results = await this.dbManager.search(embedding)
    const context = results.map(item => item.content).join('\n')
    console.log('Context:', context)
    return await this.aiGenerator.generateResponse(context, userQuestion)
  }
}
