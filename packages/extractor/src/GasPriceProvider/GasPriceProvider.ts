import { safeErrorStr, safeResult, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { PublicClient } from 'viem'
import {
  GAS_PROVIDER_STATUS,
  type GasPriceProviderState,
} from './GasPriceProvider.types'

export class GasPriceProvider {
  private client
  private updateInterval: number
  private state: GasPriceProviderState

  constructor(publicClient: PublicClient, updateInterval = 3000) {
    this.client = publicClient
    this.updateInterval = updateInterval
    this.state = { status: GAS_PROVIDER_STATUS.READY }
  }

  public start = async () => {
    if (this.state.status !== GAS_PROVIDER_STATUS.READY) return

    const [error, initialGasPrice] = await this.fetchGasPrice()
    if (error) throw error

    this.state = {
      status: GAS_PROVIDER_STATUS.STARTED,
      gasPrice: Number(initialGasPrice),
      handle: setInterval(() => this.updateGasPrice(), this.updateInterval),
    }
    logger.info(
      `[GasPriceProvider]: Started on ${this.client.chain?.id}: ${initialGasPrice}`,
    )
  }

  public stop = () => {
    if (this.state.status !== GAS_PROVIDER_STATUS.STARTED) return
    clearInterval(this.state.handle)
    this.state = { status: GAS_PROVIDER_STATUS.READY }
  }

  private fetchGasPrice = async () => {
    const [error, gasPrice] = await safeTry(this.client.getGasPrice())
    if (error) {
      return safeErrorStr('Failed to get gas price')
    }
    return safeResult(Number(gasPrice))
  }

  public updateGasPrice = async () => {
    if (this.state.status !== 'Started') {
      throw new Error('[GasPriceProvider]: provider is not started')
    }
    const [error, newGasPrice] = await this.fetchGasPrice()

    if (error) {
      logger.error('[GasPriceProvider]: ', error)
      return
    }

    logger.info(`[GasPriceProvider]: Gas price updated to ${newGasPrice}`)
    this.state.gasPrice = newGasPrice
  }

  public getCurrentGasPrice = () => {
    if (this.state.status !== 'Started')
      throw new Error('GasPriceProvider is not started')

    return this.state.gasPrice
  }

  public ready = () => {
    return this.state.status === 'Started'
  }
}
