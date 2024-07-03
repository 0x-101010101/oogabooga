import { logger } from '@oogabooga/utils'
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

    this.state = {
      status: 'Started',
      gasPrice: await this.fetchGasPrice(),
      handle: setInterval(() => this.updateGasPrice(), this.updateInterval),
    }
    logger.info(`GasPriceProvider started on ${this.client.chain?.id}`)
  }

  stop() {
    if (this.state.status !== 'Started') return
    clearInterval(this.state.handle)
    this.state = {
      status: 'Ready',
    }
  }

  private async fetchGasPrice() {
    const gasPrice = Number(await this.client.getGasPrice())
    logger.info('Gas price updated:', gasPrice)
    return gasPrice
  }

  async updateGasPrice() {
    if (this.state.status !== 'Started') {
      throw new Error('GasPriceProvider is not started')
    }
    this.state.gasPrice = await this.fetchGasPrice()
  }

  get currGasPrice() {
    if (this.state.status !== 'Started') {
      throw new Error('GasPriceProvider is not started')
    }
    return this.state.gasPrice
  }

  get ready() {
    return this.state.status === 'Started'
  }
}
