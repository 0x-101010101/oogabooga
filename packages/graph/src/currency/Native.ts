import invariant from 'tiny-invariant'
import { zeroAddress } from 'viem'
import type { ChainId } from '../chain/index.js'
import { natives } from '../config/viem.js'
import type { RToken } from '../tines/types'
import { Currency } from './Currency'
import type { Token } from './Token.js'
import type { TokenTag, Type } from './Type.js'
import { WNATIVE } from './tokens.js'
import { nativeSchema, type SerializedNative } from './zod.js'

export class Native extends Currency {
  public readonly id: string
  public readonly isNative = true as const
  public readonly isToken = false as const
  public override readonly symbol: string
  public override readonly name: string
  public readonly tokenURI: string | undefined
  public static readonly address = zeroAddress
  public readonly address = Native.address
  public readonly tags: TokenTag[] | undefined

  protected constructor(native: {
    chainId: number
    decimals: number
    symbol: string
    name: string
    tokenURI?: string | undefined
    tags?: TokenTag[] | undefined
  }) {
    super(native)
    this.id = `${native.chainId}:NATIVE`
    this.symbol = native.symbol
    this.name = native.name
    this.tokenURI = native.tokenURI
    this.tags = native.tags
  }
  public get wrapped(): Token {
    const wnative = WNATIVE[this.chainId]
    invariant(!!wnative, 'WRAPPED')
    return wnative
  }

  // public get tokenURI(): string {
  //   return `native-currency/${this.symbol.toLowerCase()}.svg`
  // }

  private static cache: Record<number, Native> = {}

  public static onChain(chainId: ChainId): Native {
    const cached = this.cache[chainId]

    if (typeof cached !== 'undefined') {
      return cached
    }

    const nativeCurrency = natives?.[chainId]

    invariant(!!nativeCurrency, 'NATIVE_CURRENCY')

    const [{ decimals, name, symbol }, tokenURI] = nativeCurrency

    const native = new Native({
      chainId,
      decimals,
      name,
      symbol,
      tokenURI,
      tags: ['bluechip', 'featured'],
    })

    this.cache[chainId] = new Native({
      chainId,
      decimals,
      name,
      symbol,
      tokenURI,
      tags: ['bluechip', 'featured'],
    })

    return native
  }

  public equals(other: Type): boolean {
    return other.isNative && other.chainId === this.chainId
  }

  public serialize(): SerializedNative {
    return nativeSchema.parse({
      isNative: this.isNative,
      name: this.name,
      symbol: this.symbol,
      decimals: this.decimals,
      chainId: this.chainId,
      tokenURI: this.tokenURI,
    })
  }

  public static deserialize(native: SerializedNative): Native {
    return Native.onChain(native.chainId as ChainId)
  }

  public get toRToken(): RToken {
    return {
      // Some tokens have no name
      name: this.name ?? '',
      address: this.address,
      // Some tokens may not have a symbol
      symbol: this.symbol ?? '',
      decimals: this.decimals,
      chainId: this.chainId,
    }
  }
}
