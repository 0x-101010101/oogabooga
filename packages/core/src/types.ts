import type * as _ from 'radash'
import { type Address, zeroAddress } from 'viem'

export type WebAddress = `https://${string}`

/**
 * Typesafe way to check if item is in array and assigns correct type to it
 */
export function isInArray<T, A extends T>(
  item: T,
  array: readonly A[],
): item is A {
  return array.includes(item as A)
}

export type RetryConfigParams = Parameters<typeof _.retry>[0]

export type GenericAsyncFunction<TResponse, TParams extends unknown[] = []> = (
  ...args: TParams
) => Promise<TResponse>

const NATIVE_TOKEN_ADDRESS = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
const NATIVE_TOKEN_ADDRESS_V2 = zeroAddress

export function isNativeAddress(addr: Address): boolean {
  return (
    addr.toLowerCase() === NATIVE_TOKEN_ADDRESS.toLowerCase() ||
    addr === NATIVE_TOKEN_ADDRESS_V2
  )
}

// Define a type that converts a number to its string literal type
type NumberToString<T extends number> = `${T}`

// Define a type that maps an array of numbers to an array of string literals
type NumberArrayToStringArray<T extends readonly number[]> = {
  [K in keyof T]: T[K] extends number ? NumberToString<T[K]> : never
}

export function numberToStringLiterals<T extends readonly number[]>(
  arr: T,
): NumberArrayToStringArray<T> {
  // biome-ignore lint: this is intended
  return arr.map((num) => `${num}`) as any
}

/**
 * Converts a number to its string representation with proper type inference
 * @param num The number to convert
 * @returns The string representation of the number
 */
export function numberToStringLiteral<T extends number>(num: T): `${T}` {
  return `${num}`
}

/**
 * Converts a string literal representing a number back to a number
 * with proper type inference
 * @param str The string representation of a number
 * @returns The numeric value with appropriate type
 */
export function stringLiteralToNumber<T extends string>(
  str: T,
): T extends `${infer N extends number}` ? N : never {
  // biome-ignore lint: this is intended
  return Number(str) as any
}
