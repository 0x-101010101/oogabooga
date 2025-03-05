import { cleanupExit } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { Server, ServerWebSocket } from 'bun'

type WebSocketData = {
  topic: string
}

export class Broadcast {
  server: Server
  connections = new Set<ServerWebSocket<WebSocketData>>()
  readonly subscribe = '/subscribe/'
  readonly publish = '/public/'
  readonly port: number

  constructor(port: number) {
    this.port = port
    this.server = this.setup()
    logger.info(`Broadcast service started ${this.port}`)
    cleanupExit(() => {
      logger.info('Stopped')
      this.server.stop(true)
    })
  }

  private getTopic(pathname: string) {
    return pathname.split('/').at(-1)
  }

  setup() {
    // biome-ignore lint/complexity/noBannedTypes: bun needs a type here even thought we have nothing to provide
    const server = Bun.serve<WebSocketData, {}>({
      fetch: async (req) => {
        const url = new URL(req.url)

        if (url.pathname.startsWith('/publish') && req.method === 'POST') {
          const body = await req.arrayBuffer()
          const topic = this.getTopic(url.pathname)
          if (!topic) {
            return new Response('Invalid topic', {
              status: 400,
            })
          }
          this.broadcast(topic, body)
        } else if (url.pathname.startsWith(this.subscribe)) {
          const topic = this.getTopic(url.pathname)
          if (
            server.upgrade(req, {
              data: {
                topic,
              },
            })
          ) {
            return
          }
        }

        return new Response('Upgrade failed')
      },
      websocket: {
        open: (ws) => {
          this.connections.add(ws)
          logger.info(`Connected ${this.connections.size} ${ws.data.topic}`)
        },
        message: (_ws, _message) => {
          // No messages to receive
        },
        close: (ws) => {
          this.connections.delete(ws)
          logger.info(`Disconnected ${this.connections.size}`)
        },
        perMessageDeflate: true,
      },
      port: this.port,
    })

    return server
  }

  broadcast(topic: string, msg: ArrayBuffer) {
    const status = {
      sent: 0,
      failed: 0,
      queued: 0,
    }

    for (const ws of this.connections) {
      if (ws.data.topic !== topic) {
        continue
      }

      const res = ws.sendBinary(msg)
      if (res > 0) {
        status.sent++
      } else if (res === 0) {
        status.failed++
      } else {
        status.queued++
      }
    }

    if (status.failed > 0) {
      logger.warning(`Broadcast failed`, status.failed)
    }

    logger.info(
      `Broadcast: ${topic} ${msg.byteLength} Sent:${status.sent}, Queued:${status.queued}, Failed:${status.failed}, Total:${this.connections.size}`,
    )
  }
}
