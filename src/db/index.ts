import type { Connection, Table } from '@lancedb/lancedb'
import * as lancedb from '@lancedb/lancedb'
import AppConfig from '../AppConfig'

export interface VectorData {
  id: number
  vector: number[]
  content: string
}

export class DatabaseManager {
  private connection: Connection | null = null
  private table: Table | null = null

  async initialize(): Promise<void> {
    try {
      this.connection = await lancedb.connect(AppConfig.instance.DB_PATH)
      await this.initializeTable()
    }
    catch (error) {
      console.error('Failed to initialize database:', error)
      throw error
    }
  }

  private async initializeTable(): Promise<void> {
    if (!this.connection)
      throw new Error('Database connection not initialized')

    const initialVector: VectorData = {
      id: 0,
      vector: new Array(AppConfig.instance.VECTOR_DIM).fill(0),
      content: '',
    }

    this.table = await this.connection.createTable(
      AppConfig.instance.TABLE_NAME,
      // @ts-expect-error
      [initialVector],
      { mode: 'overwrite' },
    )
  }

  async addVectors(vectors: VectorData[]): Promise<void> {
    if (!this.table)
      throw new Error('Table not initialized')
      // @ts-expect-error
    await this.table.add(vectors)
  }

  async search(embedding: number[], limit: number = 3): Promise<VectorData[]> {
    if (!this.table)
      throw new Error('Table not initialized')

    return await this.table.search(embedding).limit(limit).toArray()
  }

  // async dropTable(): Promise<void> {
  //   if (!this.table)
  //     throw new Error('Table not initialized')

  //   await this.table.dropColumns()
  // }
}
