import { TradeData } from "@/api/ob-api/types";

type UsePermitProps = { tradeData?: TradeData };

export const usePermit = ({ tradeData }: UsePermitProps) => {
  // const swapForm = useSwapFormContext();
  // const isGaslessTx = swapForm.watch("isGaslessTx");
  //
  // const fromToken = useOBStore.use.fromToken();
  //
  // const { signPermit, permit, isPossibleToSignPermit, isPending, error } =
  //   useTokenPermit();
  //
  // const fromTokenAmount = swapForm.watch("fromTokenAmount");
  // const debouncedFromTokenAmount = useDebouncedValue(fromTokenAmount);
  //
  // const hasPermit = useMemo(() => {
  //   const permittedValue = tradeData?.permittedValue ?? 0n;
  //   return permittedValue >= (tradeData?.amountIn ?? 0n);
  // }, [tradeData?.permittedValue, tradeData?.amountIn]);
  //
  // const requestPermit = async () => {
  //   if (signPermit && tradeData?.routeProcessorAddr) {
  //     await signPermit({
  //       value: parseUnits(debouncedFromTokenAmount ?? "0", fromToken.decimals),
  //       deadline: BigInt(Math.round((Date.now() + 20 * 60 * 1000) / 1000)),
  //       spenderAddress: isGaslessTx
  //         ? tradeData.gaslessTxForwarderAddr
  //         : tradeData.routeProcessorAddr,
  //       contractAddress: fromToken.address,
  //     });
  //   }
  // };
  //
  // return {
  //   hasPermit,
  //   requestPermit,
  //   permit,
  //   isPossibleToSignPermit,
  //   isPending,
  //   error,
  // };
};
