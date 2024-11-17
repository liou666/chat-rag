import * as fs from 'fs'
import pdfParse from 'pdf-parse'
import AppConfig from './AppConfig'

// PDF 处理器类
export class PDFProcessor {
  async extractTextChunks(pdfPath: string): Promise<string[]> {
    try {
      const dataBuffer = fs.readFileSync(pdfPath)
      const pdfData = await pdfParse(dataBuffer)
      const text = pdfData.text.replace(/\s+/g, ' ').trim()
      return text.match(
        new RegExp(`.{1,${AppConfig.instance.CHUNK_SIZE}}`, 'g'),
      ) || []
    }
    catch (error) {
      console.error('Error extracting text chunks:', error)
      throw error
    }
  }
}
