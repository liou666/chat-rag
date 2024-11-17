import { streamText } from 'ai'
import { createOllama } from 'ollama-ai-provider'
import AppConfig from '../AppConfig'

export class AIResponseGenerator {
  private model

  constructor() {
    const ollama = createOllama()
    this.model = ollama(AppConfig.instance.MODEL_NAME)
  }

  async generateResponse(
    context: string,
    userQuestion: string,
  ): Promise<string> {
    const { textStream } = await streamText({
      model: this.model,
      messages: [
        {
          role: 'system',
          content: `Here is the relevant content:\n${context}\n\nBased on the above content, answer the user's question:`,
        },
        {
          role: 'user',
          content: userQuestion,
        },
      ],
    })

    let content = ''
    for await (const message of textStream)
      content += message

    return content
  }
}
