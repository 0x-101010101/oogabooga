import { BalancerV2Error } from '../error'
import ExpiredMarketError from '../error/ExpiredMarketError'
import LockedPoolError from '../error/LockedPoolError'
import LowLiquidityError from '../error/LowLiquidityError'
import InsufficientSwapAmount from '../error/LowSwapAmount'
import PendleMathError from '../error/PendleMathError'
import SingleSideLiquidity from '../error/SingleSideLiquidityError'
import { BasketModeError, GlobalCapError, RelativeCapError } from '../router'
import {
  BrownFiInsufficientInputAmount,
  BrownFiInsufficientOutPutAmount,
} from './brownFi/errors'
import {
  BrownFiV2InsufficientInputAmount,
  BrownFiV2InsufficientOutPutAmount,
} from './brownFiV2/errors'
import { KhypeError } from './kHype/error'
// import { KhypeError } from './kHype/error'
import { NablaError } from './nabla/NablaError'
import { WooFiError } from './woofi/error'

// Centralized function to check if an error is a known liquidity/trading error
function isKnownTradingError(err: unknown): boolean {
  return (
    err instanceof LowLiquidityError ||
    err instanceof SingleSideLiquidity ||
    err instanceof InsufficientSwapAmount ||
    err instanceof BalancerV2Error ||
    err instanceof BasketModeError ||
    err instanceof ExpiredMarketError ||
    err instanceof GlobalCapError ||
    err instanceof RelativeCapError ||
    err instanceof BrownFiInsufficientInputAmount ||
    err instanceof BrownFiInsufficientOutPutAmount ||
    err instanceof NablaError ||
    err instanceof LockedPoolError ||
    err instanceof PendleMathError ||
    err instanceof WooFiError ||
    err instanceof BrownFiV2InsufficientInputAmount ||
    err instanceof BrownFiV2InsufficientOutPutAmount ||
    err instanceof KhypeError
  )
}

// For enhanced pricing - known errors are completely ignored
export function errorHandleWrap(
  doTry: () => unknown,
  doCatch: (err: unknown) => unknown,
) {
  try {
    doTry()
  } catch (err) {
    if (!isKnownTradingError(err)) {
      doCatch(err)
    }
    // Known errors are silently ignored (no callback, no action)
  }
}

// For routing - known errors skip logging but still trigger failure callback
export function routingErrorHandleWrap(
  doTry: () => unknown,
  doCatchKnown: (err: unknown) => unknown,
  doCatchUnknown: (err: unknown) => unknown,
) {
  try {
    doTry()
  } catch (err) {
    if (isKnownTradingError(err)) {
      // Known errors: no logging, but still trigger failure callback
      doCatchKnown(err)
    } else {
      // Unknown errors: log and trigger failure callback
      doCatchUnknown(err)
    }
  }
}
