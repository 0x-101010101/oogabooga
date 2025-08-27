import { VTooSmallError } from './errors'
import { ONE_18 } from './types'

export class Value {
  static minXPerT(e: bigint): bigint {
    return ONE_18 / (e + 2n) // should be good since es values are quite small
  }

  static v(t: bigint, e: bigint, x: bigint): bigint {
    const et = e * t
    const virtualBalance = x + et
    const virtualTarget = et + t
    const virtualCap = virtualTarget + t
    const value = virtualCap - virtualTarget ** 2n / virtualBalance

    if (value < 0n) {
      throw new VTooSmallError()
    }

    return value
  }

  static x(t: bigint, e: bigint, val: bigint): bigint {
    const et = e * t
    const vt = et + t
    const vc = vt + t
    const vx = vt ** 2n / (vc - val)
    return vx - et
  }

  static virtualBalance(t: bigint, e: bigint, x: bigint): bigint {
    return x + e * t
  }

  static virtualTarget(t: bigint, e: bigint): bigint {
    return e * t + t
  }

  static virtualCap(t: bigint, e: bigint): bigint {
    return e + 2n * t
  }
}
