import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import type { CoreDb } from '@oogabooga/database'
import { requestLogs } from '@oogabooga/database/src/schema/main-schema'

type Usage = {
  clientIp?: string
  serviceId: string
  clientUniqueId: string
  responseCode?: string
  route: string
  time: Date
}

type UsageParam = Omit<Usage, 'serviceId'>

export class Analytics {
  readonly MAX_QUEUE_SIZE = 10000
  private batchCount
  private db: CoreDb
  readonly serviceId: string
  private logQueue: Usage[] = []
  private debouncedSaveLogs: ReturnType<typeof _.debounce>

  constructor(serviceId: string, db: CoreDb, batchCount = 1000) {
    if (batchCount < 1 || batchCount > this.MAX_QUEUE_SIZE) {
      throw new Error(
        `Batch count must be greater than 0 and less than ${this.MAX_QUEUE_SIZE}`,
      )
    }

    this.serviceId = serviceId
    this.db = db
    this.batchCount = batchCount

    this.debouncedSaveLogs = _.debounce(
      { delay: 1000 * 15 },
      this.saveLogs.bind(this),
    )

    process.on('beforeExit', () => {
      this.debouncedSaveLogs.flush()
    })

    process.on('exit', () => {
      this.debouncedSaveLogs.flush()
    })
  }

  saveUsageData(data: UsageParam) {
    this.logQueue.push({
      ...data,
      serviceId: this.serviceId,
    })

    if (
      this.logQueue.length >= this.batchCount ||
      this.logQueue.length >= this.MAX_QUEUE_SIZE
    ) {
      this.debouncedSaveLogs.flush()
    } else {
      this.debouncedSaveLogs()
    }
  }

  private saveLogs() {
    if (this.logQueue.length === 0) {
      return
    }

    this.db
      .insert(requestLogs)
      .values(this.logQueue)
      .then(() => {
        logger.info('Saving API usage logs')
      })
      .catch((err) => {
        logger.warning('Failed to insert request log', { err })
      })

    this.logQueue.length = 0
  }
}
