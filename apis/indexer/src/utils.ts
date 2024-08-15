import { type Address, zeroAddress } from 'viem'

export function getEnv<T = string, U = T>(
  key: string,
  defaultValue?: U,
): U | T {
  const value = process.env[key]
  if (value !== undefined) {
    return value as T
  }
  if (defaultValue !== undefined) {
    return defaultValue
  }
  throw new Error(`${key} not set`)
}

const NATIVE_TOKEN_ADDRESS = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
const NATIVE_TOKEN_ADDRESS_V2 = zeroAddress

export function isNative(addr: Address): boolean {
  return (
    addr.toLowerCase() === NATIVE_TOKEN_ADDRESS.toLowerCase() ||
    addr === NATIVE_TOKEN_ADDRESS_V2
  )
}
