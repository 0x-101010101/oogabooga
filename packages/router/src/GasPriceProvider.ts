import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import type { PublicClient } from 'viem'

type State =
  | {
      status: 'Ready'
    }
  | {
      status: 'Started'
      gasPrice: number
      handle: Timer
    }

export class GasPriceProvider {
  private client
  private updateInterval: number
  private state: State

  constructor(publicClient: PublicClient, updateInterval = 3000) {
    this.client = publicClient
    this.updateInterval = updateInterval
    this.state = {
      status: 'Ready',
    }
  }

  async start() {
    // Do not start twice
    if (this.state.status !== 'Ready') return

    const [err, initialGasPrice] = await this.fetchGasPrice()

    if (err) throw err

    this.state = {
      status: 'Started',
      gasPrice: Number(initialGasPrice),
      handle: setInterval(() => this.updateGasPrice(), this.updateInterval),
    }
    logger.info(
      `GasPriceProvider started on ${this.client.chain?.id}: ${initialGasPrice}`,
    )
  }

  stop() {
    if (this.state.status !== 'Started') return
    clearInterval(this.state.handle)
    this.state = {
      status: 'Ready',
    }
  }

  private async fetchGasPrice() {
    return _.try(this.client.getGasPrice)()
  }

  async updateGasPrice() {
    if (this.state.status !== 'Started')
      throw new Error('GasPriceProvider is not started')

    const [err, newGasPrice] = await this.fetchGasPrice()

    if (err) return logger.error('Failed to fetch gas price', err)

    logger.info(`Gas price updated to ${newGasPrice}`)
    this.state.gasPrice = Number(newGasPrice)
  }

  get currGasPrice() {
    if (this.state.status !== 'Started')
      throw new Error('GasPriceProvider is not started')

    return this.state.gasPrice
  }

  get ready() {
    return this.state.status === 'Started'
  }
}
