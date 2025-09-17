import {
  FEE_SPLIT_CODE,
  HEXer,
  POSITIVE_SLIPPAGE_SPLIT_CODE,
} from '@oogabooga/graph'
import { type Address, encodeFunctionData, type Hex } from 'viem'
import { OBRouterAbi } from './abi/OBRouter.abi'
import type {
  AggregatorSwapParameters,
  SwapParameters,
  SwapTokenInfo,
} from './types'

export class RouteFactory {
  private readonly aggregatorCommandCode: number

  constructor(options: {
    aggregatorCommandCode: number
  }) {
    this.aggregatorCommandCode = options.aggregatorCommandCode
  }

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
    referralCode: number,
  ): Hex {
    return new HEXer()
      .address(outputToken)
      .uint8(0) // feeCode
      .uint8(FEE_SPLIT_CODE[referralCode] ?? 0) // feeSplitCode
      .uint8(POSITIVE_SLIPPAGE_SPLIT_CODE[referralCode] ?? 0) // slippageSplitCode
      .uint256(quote)
      .uint256(competitorOneQuote)
      .uint256(competitorTwoQuote)
      .uint8(this.aggregatorCommandCode)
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
      referralCode,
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
