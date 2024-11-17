import { streamText } from 'ai'
import { createOllama } from 'ollama-ai-provider'
import AppConfig from './AppConfig'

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
          content: `以下是相关内容：\n${context}\n\n基于以上内容，回答用户的问题：`,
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
