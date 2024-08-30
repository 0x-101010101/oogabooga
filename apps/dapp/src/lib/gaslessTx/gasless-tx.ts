// import type { TradeData } from '@/api/ob-api/types'
// import type { Address } from 'viem'
// import { WithRequired } from "@/lib/types";

export const buildSignatureMessage = (
  // tradeData: TradeData,
  // deadline: number,
  // nonce: bigint,
  // address: Address,
) => {
  // if (!tradeData.routeProcessorArgs) return;
  //
  // return {
  //   deadline,
  //   nonce,
  //   from: address,
  //   recipient: tradeData.routeProcessorArgs.to,
  //   tokenIn: tradeData.routeProcessorArgs.tokenIn,
  //   amountIn: tradeData.routeProcessorArgs.amountIn,
  //   tokenOut: tradeData.routeProcessorArgs.tokenOut,
  //   amountOutMin: tradeData.routeProcessorArgs.amountOutMin,
  //   route: tradeData?.routeProcessorArgs.routeCode,
  // };
}

// export const isTradeDataValid = (
//   tradeData?: TradeData
// ): tradeData is WithRequired<
//   TradeData,
//   "routeProcessorArgs" | "routeProcessorAddr" | "gaslessTxForwarderAddr"
// > =>
//   !!tradeData &&
//   !!tradeData.routeProcessorArgs &&
//   !!tradeData.routeProcessorAddr &&
//   !!tradeData.gaslessTxForwarderAddr;
