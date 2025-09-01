import fs from 'node:fs'
import { appendFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { logger } from '@oogabooga/core/logger'

type ResolveFunction = () => void

// Attention !!! No release timeout check !!!!
class Mutex {
  taken = false
  resolves: ResolveFunction[] = []

  async takeTurn(): Promise<void> {
    if (!this.taken) {
      this.taken = true
      return
    }
    return new Promise((res) => this.resolves.push(res))
  }

  returnTurn() {
    const res = this.resolves.shift()
    if (res === undefined) this.taken = false
    else {
      res()
    }
  }
}

// Attention!!! No records with '\n' !!!
export class PermanentCache<CacheRecord> {
  filePath?: string
  lock: Mutex = new Mutex()

  // type RecordType = Record<Fields, unknown>

  constructor(...paths: string[]) {
    if (paths.length > 0 && paths[0] !== '') {
      const filePath = path.resolve(...paths)
      this.filePath = filePath
    }
  }

  async getAllRecords(): Promise<CacheRecord[]> {
    if (this.filePath === undefined) return []

    let records: CacheRecord[] = []
    // read from the beginning
    try {
      const file = Bun.file(this.filePath)
      if (!(await file.exists())) {
        return []
      }
      const data = await file.text()
      records = data
        .split('\n')
        .filter((r) => r !== '')
        .map((s) => JSON.parse(s) as CacheRecord)
    } catch (_e) {
      throw new Error(
        `Cache ${this.filePath} in incorrect! Please fix it or remove file`,
      )
    }
    return records
  }

  getAllRecordsSync(): CacheRecord[] {
    if (this.filePath === undefined) return []

    let records: CacheRecord[] = []
    // read from the beginning
    try {
      if (!fs.existsSync(this.filePath)) {
        return []
      }
      const data = fs.readFileSync(this.filePath, 'utf8')
      records = data
        .split('\n')
        .filter((r) => r !== '')
        .map((s) => JSON.parse(s) as CacheRecord)
    } catch (_e) {
      throw new Error(
        `Cache ${this.filePath} in incorrect! Please fix it or remove file`,
      )
    }
    return records
  }

  async add(record: CacheRecord) {
    if (this.filePath === undefined) return
    try {
      const dirName = path.dirname(this.filePath)
      await mkdir(dirName, { recursive: true })
      await appendFile(this.filePath, `${JSON.stringify(record)}\n`)
    } catch (_e) {
      logger.error('Error adding CacheRecord', _e)
      // don't do anything
    }
  }

  addSync(record: CacheRecord) {
    if (this.filePath === undefined) return
    try {
      const dirName = path.dirname(this.filePath)
      fs.mkdirSync(dirName, { recursive: true })
      fs.appendFileSync(this.filePath, `${JSON.stringify(record)}\n`)
    } catch (_e) {
      logger.error('Error adding CacheRecord', _e)
      // don't do anything
    }
  }

  async findFirstBy<K extends keyof CacheRecord>(
    key: K,
    value: CacheRecord[K],
  ): Promise<CacheRecord | undefined> {
    const all = await this.getAllRecords()
    return all.find((r) => r[key] === value)
  }

  findFirstBySync<K extends keyof CacheRecord>(
    key: K,
    value: CacheRecord[K],
  ): CacheRecord | undefined {
    const all = this.getAllRecordsSync()
    return all.find((r) => r[key] === value)
  }
}
