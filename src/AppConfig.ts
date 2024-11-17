interface Config {
  readonly CHUNK_SIZE: number
  readonly VECTOR_DIM: number
  readonly MODEL_NAME: string
  readonly EMBEDDING_MODEL: string
  readonly DB_PATH: string
  readonly TABLE_NAME: string
}

class AppConfig implements Config {
  // eslint-disable-next-line no-use-before-define
  static readonly instance: AppConfig = new AppConfig()

  readonly CHUNK_SIZE = 1000
  readonly VECTOR_DIM = 384
  readonly MODEL_NAME = 'llama3.1:latest'
  readonly EMBEDDING_MODEL = 'Xenova/all-MiniLM-L6-v2'
  readonly DB_PATH = 'data/sample-lancedb'
  readonly TABLE_NAME = 'vectors'

  private constructor() {}
}
export default AppConfig
