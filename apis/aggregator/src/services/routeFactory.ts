import { HEXer } from '@oogabooga/graph'
import { type Address, encodeFunctionData, type Hex } from 'viem'
import { OBRouterAbi } from '../../abi/OBRouter.abi'
import { AGGREGATOR_COMMAND_CODE } from '../config'

export interface SwapTokenInfo {
  inputToken: Address
  inputAmount: bigint
  outputToken: Address
  outputQuote: bigint
  outputMin: bigint
  outputReceiver: Address
}

export interface SwapParameters {
  tokenInfo: SwapTokenInfo
  pathDefinition: Hex
  executor: Address
  referralCode: number
}

export interface EncodedSwapData {
  calldata: Hex
  estimatedGas: bigint
}

export interface AggregatorSwapParameters {
  tokenInfo: SwapTokenInfo
  outputToken: Address
  aggregatorRouter: Address
  aggregatorData: Hex
  aggregatorType: number
  executor: Address
  referralCode: number
  quote: bigint
  value: bigint
  competitorOneQuote: bigint
  competitorTwoQuote: bigint
}

export class RouteFactory {
  /**
   * Creates a simple path definition for a direct swap using aggregator
   * @param outputToken - The output token address
   * @param aggregatorType - The type of aggregator to use (default: HYPERBLOOM)
   * @param aggregatorRouter - The aggregator router address
   * @param aggregatorData - The aggregator-specific data
   * @returns Encoded path definition
   */
  createAggregatorPathDefinition(
    tokenInfo: SwapTokenInfo,
    outputToken: Address,
    aggregatorRouter: Address,
    aggregatorData: Hex,
    aggregatorType: number,
    quote: bigint,
    value: bigint,
    competitorOneQuote: bigint,
    competitorTwoQuote: bigint,
  ): Hex {
    return new HEXer()
      .address(outputToken)
      .uint8(0) // feeCode
      .uint8(0) // feeSplitCode
      .uint8(0) // slippageSplitCode
      .uint256(quote)
      .uint256(competitorOneQuote)
      .uint256(competitorTwoQuote)
      .uint8(AGGREGATOR_COMMAND_CODE)
      .uint8(aggregatorType)
      .address(tokenInfo.inputToken)
      .address(aggregatorRouter)
      .uint256(tokenInfo.inputAmount)
      .uint256(value)
      .hexData(aggregatorData)
      .toString0x()
  }

  /**
   * Creates swap parameters and encodes calldata for aggregator-based swaps
   * @param params - The aggregator swap parameters
   * @returns The encoded swap calldata
   */
  createAggregatorSwapCalldata(params: AggregatorSwapParameters): Hex {
    const {
      tokenInfo,
      outputToken,
      aggregatorRouter,
      aggregatorData,
      aggregatorType,
      quote,
      value,
      competitorOneQuote,
      competitorTwoQuote,
      executor,
      referralCode,
    } = params

    // Create the path definition using the aggregator
    const pathDefinition = this.createAggregatorPathDefinition(
      tokenInfo,
      outputToken,
      aggregatorRouter,
      aggregatorData,
      aggregatorType,
      quote,
      value,
      competitorOneQuote,
      competitorTwoQuote,
    )

    // Create swap parameters
    const swapParams: SwapParameters = {
      tokenInfo,
      pathDefinition,
      executor,
      referralCode,
    }

    // Encode the swap calldata
    return this.encodeSwapCalldata(swapParams)
  }

  /**
   * Encodes the swap method calldata for OBRouter
   * @param params - The swap parameters including tokenInfo, pathDefinition, executor, and referralCode
   * @returns The encoded calldata as a hex string
   */
  encodeSwapCalldata(params: SwapParameters): Hex {
    const { tokenInfo, pathDefinition, executor, referralCode } = params

    return encodeFunctionData({
      abi: OBRouterAbi,
      functionName: 'swap',
      args: [tokenInfo, pathDefinition, executor, referralCode],
    })
  }
}
