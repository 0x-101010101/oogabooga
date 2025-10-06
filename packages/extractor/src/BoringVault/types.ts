import type { ChainId } from '@oogabooga/graph/chain'
import type { ChainLiquidityProviders } from '@oogabooga/graph/router'
import type { RToken } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'

/**
 * @param teller teller address
 * @param sharesToken shares token address (vault token that vault sends to the user)
 * @param accountant accountant address
 * @param decimals decimals of the shares token
 * @param depositAsset deposit asset addresses
 * @param depositGasEstimate deposit gas estimate
 */
export type FactoryBoringVault = {
  teller: Address
  sharesToken: Address
  accountant: Address
  decimals: number
  depositAsset: Address[]
  depositGasEstimate: number
  depositorContract?: Address
  liquidityProvider: ChainLiquidityProviders<ChainId>
}
/**
 * @param sharesToken shares token address (vault token that vault sends to the user)
 * @param token0 token0 address
 * @param token1 token1 address
 * @param quoteRate rate to divide the base rate with, fetched from price oracle
 * @param interactionContract interaction contract address (either the teller or the depositor contract)
 * @param accountant accountant address
 * @param decimals decimals of the shares token
 * @param depositGasEstimate deposit gas estimate
 */
export type BoringVaultState = {
  sharesToken: Address
  token0: RToken
  token1: RToken
  quoteRate: number
  interactionContract: Address
  usesDepositorContract: boolean
  accountant: Address
  decimals: number
  depositGasEstimate: number
  liquidityProvider: ChainLiquidityProviders<ChainId>
}
