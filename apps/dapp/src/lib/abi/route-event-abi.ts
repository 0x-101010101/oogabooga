export const ROUTE_EVENT_ABI =
  "event Swap(address sender, uint256 inputAmount, address inputToken, uint256 amountOut, address outputToken, int256 slippage, uint32 referralCode)" as const;

export const ROUTER_ERROR_ABI = [
  "error NativeDepositValueMismatch(uint256 expected, uint256 received)",
  "error MinimumOutputGreaterThanQuote(uint256 outputMin, uint256 outputQuote)",
  "error MinimumOutputIsZero()",
  "error SameTokenInAndOut(address token)",
  "error SlippageExceeded(uint256 amountOut, uint256 outputMin)",
  "error ReferralCodeInUse(uint32 referralCode)",
  "error FeeTooHigh(uint64 fee)",
  "error InvalidFeeForCode(uint64 fee)",
  "error NullBeneficiary()",
  "error InvalidRouterFundsTransfer()",
  "error InvalidNativeTransfer()",
] as const;
