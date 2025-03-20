import { Worker } from 'node:worker_threads'
import { type SafePromise, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type {
  OBRouteResult,
  PendingTask,
  Task,
  WorkerResult,
  WorkerWithState,
} from './types'
logger.init('worker-pool-logger', 'M/A', '', '')

class WorkerPool {
  public enableWorkers: boolean
  private workers: WorkerWithState[] = []
  private taskQueue: Task[] = []
  private pendingTasks: Map<number, PendingTask> = new Map()
  private taskIdCounter = 0

  constructor(script: string, enableWorkers: boolean, workerCount = 4) {
    this.enableWorkers = enableWorkers
    if (!enableWorkers) return

    for (let i = 0; i < workerCount; i++) {
      const worker = new Worker(script) as WorkerWithState
      worker.on('message', (msg: WorkerResult) => this.handleMessage(msg))
      worker.on('error', (err) => logger.error(`Worker error: ${err}`))
      worker.isBusy = false
      this.workers.push(worker)
    }
    logger.info(`Running workers on ${workerCount} threads`)
  }

  private handleMessage({ resultId, result }: WorkerResult): void {
    const task = this.pendingTasks.get(resultId)
    if (task) {
      task.resolve(result)
      this.pendingTasks.delete(resultId)
    }
    const worker = this.workers.find(
      (w) => w.isBusy && !this.pendingTasks.has(resultId),
    )
    if (worker) worker.isBusy = false
    this.processQueue()
  }

  private processQueue(): void {
    while (this.taskQueue.length > 0 && this.workers.some((w) => !w.isBusy)) {
      const task = this.taskQueue.shift()
      const idleWorker = this.workers.find((w) => !w.isBusy)
      if (idleWorker && task) {
        idleWorker.isBusy = true
        idleWorker.postMessage({ id: task.id, payload: task.data })
      }
    }
  }

  public enqueue<T>(taskData: T): SafePromise<OBRouteResult | null> {
    return safeTry(
      new Promise((resolve) => {
        const taskId = this.taskIdCounter++
        this.taskQueue.push({
          id: taskId,
          data: taskData,
        })
        this.pendingTasks.set(taskId, { resolve })
        this.processQueue()
      }),
    )
  }

  public terminate(): void {
    this.workers.forEach((worker) => worker.terminate())
  }
}

export default WorkerPool
