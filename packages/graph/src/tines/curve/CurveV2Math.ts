/**
 * Exact replication of CurveTwocryptoMath Vyper contract
 * This implements the get_y function with precise intermediate scaling
 */

import invariant from 'tiny-invariant'

const N_COINS = 2n
const A_MULTIPLIER = 10000n
const MIN_GAMMA = 10n ** 10n
const MAX_GAMMA_SMALL = 2n * 10n ** 16n
const MAX_GAMMA = 199n * 10n ** 15n
const MIN_A = (N_COINS ** N_COINS * A_MULTIPLIER) / 10n
const MAX_A = N_COINS ** N_COINS * A_MULTIPLIER * 1000n

function min(a: bigint, b: bigint): bigint {
  return a < b ? a : b
}

function abs(x: bigint): bigint {
  return x < 0n ? -x : x
}

function isqrt(n: bigint): bigint {
  if (n < 0n) throw new Error('Square root of negative number')
  if (n < 2n) return n

  let x = n
  let y = (x + 1n) / 2n

  while (y < x) {
    x = y
    y = (x + n / x) / 2n
  }

  return x
}

// Exact replication of Vyper _snekmate_log_2
function _snekmate_log_2(x: bigint, roundup: boolean): bigint {
  let value = x
  let result = 0n

  if (x >> 128n !== 0n) {
    value = x >> 128n
    result = 128n
  }
  if (value >> 64n !== 0n) {
    value = value >> 64n
    result = result + 64n
  }
  if (value >> 32n !== 0n) {
    value = value >> 32n
    result = result + 32n
  }
  if (value >> 16n !== 0n) {
    value = value >> 16n
    result = result + 16n
  }
  if (value >> 8n !== 0n) {
    value = value >> 8n
    result = result + 8n
  }
  if (value >> 4n !== 0n) {
    value = value >> 4n
    result = result + 4n
  }
  if (value >> 2n !== 0n) {
    value = value >> 2n
    result = result + 2n
  }
  if (value >> 1n !== 0n) {
    result = result + 1n
  }

  if (roundup && 1n << result < x) {
    result = result + 1n
  }

  return result
}

function pow_mod256(base: bigint, exp: bigint): bigint {
  if (exp === 0n) return 1n
  let result = 1n
  let b = base
  let e = exp

  while (e > 0n) {
    if (e % 2n === 1n) {
      result = (result * b) % 2n ** 256n
    }
    b = (b * b) % 2n ** 256n
    e = e / 2n
  }

  return result
}

// Exact replication of Vyper _cbrt
function _cbrt(x: bigint): bigint {
  let xx: bigint
  let scale_factor = 1n

  if (x >= 115792089237316195423570985008687907853269n * 10n ** 18n) {
    xx = x
    scale_factor = 10n ** 12n
  } else if (x >= 115792089237316195423570985008687907853269n) {
    xx = x * 10n ** 18n
    scale_factor = 10n ** 6n
  } else {
    xx = x * 10n ** 36n
  }

  const log2x = _snekmate_log_2(xx, false)
  const remainder = log2x % 3n

  let a =
    (pow_mod256(2n, log2x / 3n) * pow_mod256(1260n, remainder)) /
    pow_mod256(1000n, remainder)

  // 7 Newton-Raphson iterations (unrolled)
  for (let i = 0; i < 7; i++) {
    a = (2n * a + xx / (a * a)) / 3n
  }

  return a * scale_factor
}

// Exact replication of Vyper get_y function
export function get_y(
  _ANN: bigint,
  _gamma: bigint,
  _x: [bigint, bigint],
  _D: bigint,
  i: number,
): [bigint, bigint] {
  // Safety checks
  if (_ANN <= MIN_A - 1n || _ANN >= MAX_A + 1n)
    throw new Error('Unsafe values A')
  if (_gamma <= MIN_GAMMA - 1n || _gamma >= MAX_GAMMA + 1n)
    throw new Error('Unsafe values gamma')
  if (_D <= 10n ** 17n - 1n || _D >= 10n ** 15n * 10n ** 18n + 1n)
    throw new Error('Unsafe values D')

  let lim_mul = 100n * 10n ** 18n // 100.0
  if (_gamma > MAX_GAMMA_SMALL) {
    lim_mul = (lim_mul * MAX_GAMMA_SMALL) / _gamma // smaller than 100.0
  }

  // Convert to signed integers for intermediate calculations
  const ANN = _ANN
  const gamma = _gamma
  const D = _D
  const x_j = _x[1 - i]
  invariant(x_j !== undefined, 'x_j must be defined')
  const gamma2 = gamma * gamma

  // K0_i: (10**18 * N_COINS) * x_j / D
  const K0_i = (10n ** 18n * N_COINS * x_j) / D
  if (K0_i < 10n ** 36n / lim_mul || K0_i > lim_mul) {
    throw new Error('Unsafe values x[i]')
  }

  const ann_gamma2 = ANN * gamma2

  // a = 10**36 / N_COINS**2 = 10**32
  let a = 10n ** 32n

  // b = ANN*D*gamma2/4/10000/x_j/10**4 - 10**32*3 - 2*gamma*10**14
  let b =
    (D * ann_gamma2) / 400000000n / x_j -
    10n ** 32n * 3n -
    2n * gamma * 10n ** 14n

  // c = 10**32*3 + 4*gamma*10**14 + gamma2/10**4 + 4*ANN*gamma2*x_j/D/10000/4/10**4 - 4*ANN*gamma2/10000/4/10**4
  let c =
    10n ** 32n * 3n +
    4n * gamma * 10n ** 14n +
    gamma2 / 10n ** 4n +
    (((4n * ann_gamma2) / 400000000n) * x_j) / D -
    (4n * ann_gamma2) / 400000000n

  // d = -(10**18+gamma)**2 / 10**4
  let d = -((10n ** 18n + gamma) ** 2n) / 10n ** 4n

  // delta0: 3*a*c/b - b
  let delta0 = (3n * a * c) / b - b

  // delta1: 9*a*c/b - 2*b - 27*a**2/b*d/b
  let delta1 = 3n * delta0 + b - (((27n * a * a) / b) * d) / b

  // Scale down to prevent overflow (exact Vyper logic)
  let divider = 1n
  const threshold = min(min(abs(delta0), abs(delta1)), a)

  if (threshold > 10n ** 48n) divider = 10n ** 30n
  else if (threshold > 10n ** 46n) divider = 10n ** 28n
  else if (threshold > 10n ** 44n) divider = 10n ** 26n
  else if (threshold > 10n ** 42n) divider = 10n ** 24n
  else if (threshold > 10n ** 40n) divider = 10n ** 22n
  else if (threshold > 10n ** 38n) divider = 10n ** 20n
  else if (threshold > 10n ** 36n) divider = 10n ** 18n
  else if (threshold > 10n ** 34n) divider = 10n ** 16n
  else if (threshold > 10n ** 32n) divider = 10n ** 14n
  else if (threshold > 10n ** 30n) divider = 10n ** 12n
  else if (threshold > 10n ** 28n) divider = 10n ** 10n
  else if (threshold > 10n ** 26n) divider = 10n ** 8n
  else if (threshold > 10n ** 24n) divider = 10n ** 6n
  else if (threshold > 10n ** 20n) divider = 10n ** 2n

  a = a / divider
  b = b / divider
  c = c / divider
  d = d / divider

  // Recalculate with scaled values
  delta0 = (3n * a * c) / b - b
  delta1 = 3n * delta0 + b - (((27n * a * a) / b) * d) / b

  // sqrt_arg: delta1**2 + 4*delta0**2/b*delta0
  const sqrt_arg = delta1 ** 2n + ((4n * delta0 ** 2n) / b) * delta0

  if (sqrt_arg <= 0n) {
    // Fallback to Newton method
    throw new Error('Newton fallback needed - not implemented')
  }

  const sqrt_val = isqrt(sqrt_arg)

  // Calculate cube roots
  const b_cbrt = b > 0n ? _cbrt(b) : -_cbrt(-b)

  const second_cbrt =
    delta1 > 0n
      ? _cbrt((delta1 + sqrt_val) / 2n)
      : -_cbrt((sqrt_val - delta1) / 2n)

  // C1: b_cbrt**2/10**18*second_cbrt/10**18
  const C1 = ((b_cbrt ** 2n / 10n ** 18n) * second_cbrt) / 10n ** 18n

  // root: (10**18*C1 - 10**18*b - 10**18*b*delta0/C1)/(3*a)
  const root =
    (10n ** 18n * C1 - 10n ** 18n * b - (10n ** 18n * b * delta0) / C1) /
    (3n * a)

  // Final result
  const y_out = ((D ** 2n / x_j) * root) / 4n / 10n ** 18n

  // Safety check
  const frac = (y_out * 10n ** 18n) / _D
  if (frac < 10n ** 36n / N_COINS / lim_mul || frac > lim_mul / N_COINS) {
    throw new Error('Unsafe value for y')
  }

  return [y_out, root]
}
