import * as path from 'path'
import { RAGApplication } from './modules/rag'
async function main() {
  try {
    const app = new RAGApplication()
    await app.initialize()

    console.time('processPDF')
    await app.processPDF(path.resolve('example.pdf'))
    console.timeEnd('processPDF')

    const response = await app.query('?', 'runtime')
    console.log(response)
  }
  catch (error) {
    console.error('Application error:', error)
    process.exit(1)
  }
}

main()
