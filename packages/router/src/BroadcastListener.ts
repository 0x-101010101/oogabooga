import { logger } from '@oogabooga/core/logger'

export type BroadcastListenerConfig = {
  url: string
  topic: string
  retryInterval?: number
  eventListener: (blob: ArrayBuffer) => void
}

export class BroadcastListener {
  socket
  readonly wsUrl: string
  readonly retryInterval: number
  readonly eventListener: (blob: ArrayBuffer) => void
  retryLock = false

  constructor({
    url,
    topic,
    retryInterval = 1000,
    eventListener,
  }: BroadcastListenerConfig) {
    this.wsUrl = `${url}/subscribe/${topic}`
    this.retryInterval = retryInterval
    this.eventListener = eventListener
    this.socket = this.connect()
    logger.info(`Start broadcast listener: ${this.wsUrl}`)
  }

  connect() {
    const socket = new WebSocket(this.wsUrl)

    socket.addEventListener('message', (event) => {
      this.eventListener(event.data)
    })

    socket.addEventListener('open', (_event) => logger.info('Connected'))

    socket.addEventListener('error', (e) => {
      logger.info('Error, retrying again', e)
      this.retry()
    })

    socket.addEventListener('close', () => {
      logger.info('Closed, retrying again')
      this.retry()
    })

    this.retryLock = false

    return socket
  }

  async retry() {
    // Prevents multiple retries from happening simultaneously
    if (this.retryLock) return
    this.retryLock = true
    await Bun.sleep(this.retryInterval)
    this.socket = this.connect()
  }
}
