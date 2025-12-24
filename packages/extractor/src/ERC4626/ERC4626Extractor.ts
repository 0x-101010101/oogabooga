import { AddressMap, multicallWithBlock } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import type { Token } from '@oogabooga/graph/currency'
import {
  type ChainLiquidityProviders,
  ERC4626PoolCode,
} from '@oogabooga/graph/router'
import {
  ERC4626RPool,
  type ERC4626SupportedDirection,
} from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import invariant from 'tiny-invariant'
import type { PublicClient } from 'viem'
import type { BlockEmitter } from '..'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { OBReaderAbi } from '../OBReader.abi'
import type { TokenManager } from '../TokenManager'

export type VaultMetadata = {
  address: Address
  supportedDirection: ERC4626SupportedDirection
  liquidityProvider: ChainLiquidityProviders
  swapGasCostBuy: number
  swapGasCostSell: number
}
export type FactoryERC4626 = {
  vaults: VaultMetadata[]
}

export type ERC4626VaultState = {
  asset: Token
  vault: Token
  totalSupply: bigint
  totalAssets: bigint
  metadata: VaultMetadata
}

export class ERC4626Extractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly blockEmitter: BlockEmitter
  readonly obReader: Address

  vaults = new AddressMap<ERC4626VaultState>()
  vaultMetadata: AddressMap<VaultMetadata>
  latestBlock = 0n

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('ERC4626')

  constructor(
    client: PublicClient,
    factory: FactoryERC4626,
    tokenManager: TokenManager,
    blockEmitter: BlockEmitter,
    obReader: Address,
  ) {
    this.client = client
    this.blockEmitter = blockEmitter
    this.tokenManager = tokenManager
    this.obReader = obReader

    this.vaultMetadata = new AddressMap<VaultMetadata>(
      factory.vaults.map((vault) => [vault.address, vault]),
    )

    // Update based on blocks being emitted
    this.blockEmitter.on('new-block', () => this.addOrUpdateVaults())
  }

  async start() {
    const startTime = performance.now()

    await this.addOrUpdateVaults()

    logger.info(
      `ERC4626Ext is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.vaults.size} pools`,
    )
  }

  async addOrUpdateVaults() {
    const { blockNumber, results: vaultStates } = await multicallWithBlock(
      this.client,
      {
        contracts: this.vaultMetadata
          .keys()
          .map(
            (address) =>
              ({
                address: this.obReader,
                abi: OBReaderAbi,
                functionName: 'readERC4626State',
                args: [address],
              }) as const,
          )
          .toArray(),
        allowFailure: false,
      },
    )

    if (this.latestBlock >= blockNumber) {
      logger.info(`ERC4626Ext: outdated block ${blockNumber}`)
      return
    }

    for (const [metadata, [assetAddress, totalSupply, totalAssets]] of _.zip(
      this.vaultMetadata.values().toArray(),
      vaultStates,
    )) {
      const vaultAddress = metadata.address
      const vault = this.vaults.get(vaultAddress)
      // Check block numbers
      if (vault) {
        vault.totalAssets = totalAssets
        vault.totalSupply = totalSupply
      } else {
        const asset = await this.tokenManager.findToken(assetAddress)
        const vaultToken = await this.tokenManager.findToken(vaultAddress)

        invariant(asset, `ERC4626Ext: asset not found ${assetAddress}`)
        invariant(vaultToken, `ERC4626Ext: vault not found ${vaultAddress}`)

        this.vaults.set(vaultAddress, {
          asset,
          vault: vaultToken,
          totalSupply,
          totalAssets,
          metadata,
        })
      }
    }
    this.latestBlock = blockNumber
  }

  private getPoolCode(vault: ERC4626VaultState): ERC4626PoolCode {
    return new ERC4626PoolCode(
      new ERC4626RPool({
        address: vault.metadata.address,
        token0: vault.asset.toRToken,
        token1: vault.vault.toRToken,
        reserve0: vault.totalSupply,
        reserve1: vault.totalAssets,
        swapGasCostBuy: vault.metadata.swapGasCostBuy,
        swapGasCostSell: vault.metadata.swapGasCostSell,
        supportedDirection: vault.metadata.supportedDirection,
      }),
      vault.metadata.liquidityProvider,
    )
  }

  getCurrentPoolCodes(): ERC4626PoolCode[] {
    return this.vaults
      .values()
      .map((ps) => this.getPoolCode(ps))
      .toArray()
  }

  isStarted(): boolean {
    return this.vaults.size > 0
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.vaults.size, {
      vaultMetadataCount: this.vaultMetadata.size,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = { active: this.vaults.size }

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.vaults.size,
      poolsByStatus,
      {
        vaultMetadataCount: this.vaultMetadata.size,
      },
    )
  }

  takeMemorySnapshot(label: string) {
    this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
