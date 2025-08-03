import { hyperEvm, toLowerCaseAddress } from '@oogabooga/core'
import * as Sentry from '@sentry/nextjs'
import type { DefaultError } from '@tanstack/query-core'
import { readContracts } from '@wagmi/core'
import { type ClassValue, clsx } from 'clsx'
import type { ChangeEvent } from 'react'
import { twMerge } from 'tailwind-merge'
import {
  type Address,
  decodeErrorResult,
  erc20Abi,
  formatUnits,
  type Hash,
  type Hex,
  hexToNumber,
  parseAbi,
  slice,
} from 'viem'
import { arbitrum, arbitrumSepolia, berachain } from 'viem/chains'
import type { Token, TokenPricesResult } from '@/api/ob-api/types'
import { config } from '@/components/providers/providers'
import {
  DEFAULT_CHAIN,
  DEFAULT_CHAIN_ID,
  IS_DEV_ENV,
  type SupportedChainIds,
  WRAPPED_NATIVE_TOKEN_ADDRESS,
} from '@/config/env'
import { ROUTER_ERROR_ABI } from '@/lib/abi/route-event-abi'
import { EPSILON, EXCLUDED_ERROR_MESSAGES } from '@/lib/constants/constants'
import type { PriceData, Signature } from '@/lib/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const getNonNativeTokenAddress = (
  token: Token,
  chainId: SupportedChainIds,
): Address => {
  return token?.isNative
    ? WRAPPED_NATIVE_TOKEN_ADDRESS[chainId ?? DEFAULT_CHAIN_ID]
    : (token?.address ??
        WRAPPED_NATIVE_TOKEN_ADDRESS[chainId ?? DEFAULT_CHAIN_ID])
}

// rounds amount to integer, 2 decimals if its 123.123123 or - 123.123123, to significantFigures = 3 if its 0.000023423423 -> 0.0000234
export const roundAmount = (
  amount: number | string | undefined,
  decimals = 3,
  bigAmountDecimals?: number,
): number => {
  if (!amount) return 0

  const numAmount = Number(amount)

  if (Number.isInteger(numAmount)) return numAmount

  if (numAmount > -1 && numAmount < 1) {
    const multiplier =
      10 ** (decimals - Math.floor(Math.log10(Math.abs(numAmount))) - 1)

    return Math.round(numAmount * multiplier) / multiplier
  }

  return Number(numAmount.toFixed(bigAmountDecimals ?? decimals))
}

// formats usd amount 234675 => $234,675
export const formatUsd = (value: number | string, digits?: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits ?? 2,
    maximumFractionDigits: digits ?? 2,
    useGrouping: true,
  })
    .format(Number(value))
    .replace(/,/g, ' ')

export const formatBigIntTokenAmount = (
  number?: bigint,
  tokenDecimals?: number,
  symbol?: string,
  spaces?: boolean,
  roundDecimals = 6,
  bigAmountDecimals?: number,
): string => {
  let formattedNumber = String(
    roundAmount(
      formatUnits(number ?? 0n, tokenDecimals ?? 18),
      roundDecimals,
      bigAmountDecimals,
    ),
  )

  if (spaces) formattedNumber = formatWithSpaces(formattedNumber)
  if (symbol) formattedNumber += ` ${symbol.toUpperCase()}`

  return formattedNumber
}

export function calculateGasMargin(value: number, marginPercent: number) {
  return Math.ceil(value * (1 + marginPercent / 100))
}

export const getNumberFromBigIntTokenAmount = (
  number: bigint | undefined,
  tokenDecimals = 18,
): number =>
  number ? Number.parseFloat(formatUnits(number ?? 0n, tokenDecimals ?? 18)) : 0

export const formatPercent = (value?: number) =>
  value || value === 0 ? `${roundAmount(value * 100, 2)}%` : '0%'

export const formatPriceData = (
  tokenBalanceResult?: string | number | bigint | undefined,
  decimals?: number,
  usdPriceData?: TokenPricesResult,
  tokenAddress?: Address,
): PriceData => {
  const balance = formatBigIntTokenAmount(
    BigInt(tokenBalanceResult ?? 0),
    decimals,
  )

  const usdPrice =
    usdPriceData?.[toLowerCaseAddress((tokenAddress ?? '') as Address)]
  const usdBalance = usdPrice
    ? roundAmount(Number(balance) * usdPrice)
    : undefined

  return { balance, usdBalance }
}

export const handleAmountInputChange = (
  e: ChangeEvent<HTMLInputElement>,
  onChange?: (...event: any[]) => void,
  possibleDecimals = 6,
  allowDecimals = true,
  maxAmount?: number,
) => {
  let inputValue = e.target.value

  inputValue =
    inputValue[0] === ' '
      ? ` ${inputValue.replace(/[^0-9.,]/g, '')}`
      : inputValue.replace(/[^0-9.,]/g, '')

  inputValue = inputValue.replace(',', '.')
  if (inputValue.indexOf('.') !== inputValue.lastIndexOf('.')) {
    inputValue = inputValue.replace(/\.(?=.*\.)/g, '')
  }

  if (/^0[1-9]/.test(inputValue)) {
    inputValue = inputValue.substring(1)
  }

  if (inputValue === '' || inputValue === '.') {
    e.target.value = inputValue
    if (onChange) {
      onChange(e)
    }
    return
  }

  let parts = inputValue.split('.')
  if (!allowDecimals) {
    inputValue = parts[0]
    const numericValue = Number.parseFloat(parts.join('.'))
    if (numericValue < 1 || Number.isNaN(numericValue)) {
      inputValue = '1'
      parts = ['1']
    }
  } else {
    const dotIndex = inputValue.indexOf('.')
    const commaIndex = inputValue.indexOf(',')

    if (dotIndex !== -1 && commaIndex !== -1) {
      inputValue = inputValue.replace(',', '')
    }

    if (inputValue.indexOf('.') !== inputValue.lastIndexOf('.')) {
      inputValue = inputValue.slice(0, -1)
    }

    parts = inputValue.split('.')
    if (parts[1] && parts[1].length > (possibleDecimals ?? 6)) {
      return
    }
  }

  const numericValue = Number.parseFloat(parts.join('.'))
  if (
    maxAmount !== undefined &&
    !Number.isNaN(numericValue) &&
    numericValue > maxAmount
  ) {
    inputValue = maxAmount.toFixed(0)
    parts = inputValue.split('.')
  }

  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

  e.target.value = parts.join(allowDecimals ? '.' : '')

  if (onChange) {
    onChange(e)
  }
}

export const getExplorerLink = (
  address: Hash | Address | undefined,
  type: 'address' | 'hash',
  chainId: number | undefined,
): string => {
  let explorerLink = ''
  const curChainId = Number(chainId)
  if (curChainId === hyperEvm.id) {
    explorerLink = 'https://hyperevmscan.io'
  } else if (curChainId === arbitrum.id) {
    explorerLink = arbitrum.blockExplorers.default.url
  } else if (curChainId === arbitrumSepolia.id) {
    explorerLink = arbitrumSepolia.blockExplorers.default.url
  } else if (curChainId === berachain.id) {
    explorerLink = berachain.blockExplorers.default.url
  } else {
    if (DEFAULT_CHAIN.blockExplorers?.default.url) {
      explorerLink = DEFAULT_CHAIN.blockExplorers?.default.url
    } else return '#'
  }

  if (type === 'address') {
    return `${explorerLink}/address/${address}`
  }

  return `${explorerLink}/tx/${address}`
}

export const getErrorArray = (error: DefaultError | null) =>
  error ? [error] : null

export const formatLargeNumber = (
  number: number,
  threshold = 1000,
  digits = 1,
): string => {
  const suffixes = ['K', 'M', 'B', 'T', 'q', 'Q', 'S', 'Sp', 'O', 'N']
  const absoluteNumber = Math.abs(number)

  if (absoluteNumber < threshold) {
    return number.toFixed(2)
  }

  let suffixIndex = Math.floor((Math.log10(absoluteNumber) - 3) / 3)
  if (suffixIndex >= suffixes.length) {
    suffixIndex = suffixes.length - 1
  }

  const size = 1000 ** (suffixIndex + 1)
  const formattedNumber = (number / size).toFixed(digits)
  return `${formattedNumber}${suffixes[suffixIndex]}`
}

export const splitECDSASignature = (signature: Hex): Signature => {
  const [r, s, v] = [
    slice(signature, 0, 32),
    slice(signature, 32, 64),
    slice(signature, 64, 65),
  ]

  return {
    r,
    s,
    v: hexToNumber(v),
  }
}

export const formatTokenSymbol = (symbol: string | undefined): string =>
  symbol?.toUpperCase() ?? ''

export const cutTokenSymbol = (symbol: string | undefined, length: number) => {
  if (!symbol) return ''

  const cutSymbol = symbol.slice(0, length)
  const cutSymbolLength = cutSymbol.length

  return `${cutSymbol}${cutSymbolLength < symbol.length ? '...' : ''}`
}

export const formatTokenBalance = (balance: number): string => {
  return balance < EPSILON ? '0' : balance.toString()
}

export const getConversionRates = (
  price: number,
  fromDecimals: number,
  toDecimals: number,
): [number, number] => {
  if (fromDecimals === toDecimals) return [price, 1 / price]
  const fromToPrice = price * 10 ** (fromDecimals - toDecimals)
  const toFromPrice = 1 / fromToPrice
  return [fromToPrice, toFromPrice]
}

export const decodeRouterError = (errorData: Hex) => {
  try {
    const { errorName, args } = decodeErrorResult({
      abi: parseAbi(ROUTER_ERROR_ABI),
      data: errorData,
    })
    return { errorName, args }
  } catch (e: any) {
    Sentry.captureException(e, {
      tags: { source: 'decodeRouterError' },
      user: {
        hash: errorData,
      },
      extra: {
        messageData: e?.message,
        stack: e?.stack,
        name: e?.name,
        cause: e?.cause,
      },
    })
  }
  return { errorName: undefined, args: undefined }
}

export const convertBlobToDataURL = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Error reading blob as data URL'))
    reader.readAsDataURL(blob)
  })
}

export const formatWithSpaces = (value: string | undefined): string => {
  if (!value) return ''

  const parts = value.split('.')
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return parts.join('.')
}

export const isEqualAddress = (
  address1: Address | undefined,
  address2: Address | undefined,
) => {
  if (!address1 || !address2) return false

  return address1.toLowerCase() === address2.toLowerCase()
}

export const isExcludedError = (error: any) =>
  EXCLUDED_ERROR_MESSAGES.some(
    (msg) =>
      error?.shortMessage?.includes(msg) || error?.message?.includes(msg),
  )

export type ExtractElysiaReturn<T extends (...args: any) => any> = NonNullable<
  Awaited<ReturnType<T>>
>

export const formatAddressString = (
  address: Hash | Address,
  visibleLength = 4,
) => {
  return `${address.slice(0, visibleLength)}...${address.slice(-visibleLength)}`
}

export const numberBigintStringValue = (value: string) =>
  Number(value.split('.')[0])

export const isArbitrum = (chainId: number | undefined) =>
  IS_DEV_ENV ? chainId === arbitrumSepolia.id : chainId === arbitrum.id

export const fetchTokenData = (
  address: Address,
  chainId: number | undefined,
) => {
  const userTokenContract = {
    address,
    abi: erc20Abi,
    chainId: chainId ?? DEFAULT_CHAIN_ID,
  } as const

  return readContracts(config, {
    contracts: [
      {
        ...userTokenContract,
        functionName: 'name',
      },
      {
        ...userTokenContract,
        functionName: 'symbol',
      },
      {
        ...userTokenContract,
        functionName: 'decimals',
      },
    ],
  })
}

export const getTwitterUsername = (twitterLink: string): string | null => {
  const regex =
    /(?:https?:\/\/)?(?:www\.)?(?:twitter\.com|x\.com)\/([a-zA-Z0-9_]+)/
  const match = twitterLink.match(regex)
  return match ? match[1] : null
}

export const isAppChain = (chainId: number | undefined) =>
  chainId === DEFAULT_CHAIN.id

export const formatSourceName = (source: string) => {
  if (source === 'Bex') return 'BeraSwap'

  return source
}

export const formatPascal = (input: string): string => {
  return input.replace(/([A-Z])/g, ' $1').trim()
}

export const capitalizeFirstLetter = (value: string): string => {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export const formatLPName = (name: string): string => {
  if (name === 'KodiakPanda') return 'Panda Factory'
  if (name === 'Webera') return 'WeBera'
  if (name === 'BurrBearFX') return 'BurrBear FX'
  if (name === 'OrigamiIBGTVault') return 'Origami oriBGT Vault'
  if (name === 'OpenStateIBGTVault') return 'OpenState osBGT Vault'
  if (name === 'PendleSY') return 'Pendle SY'
  if (name === 'PendlePtMarket') return 'Pendle PT'
  if (name === 'IBera') return 'iBera'
  if (name === 'YBera') return 'yBera'
  if (name === 'CurveStableNG') return 'Curve Stable NG'
  if (name === 'sWBera') return 'sWBERA'
  if (name === 'STHype') return 'stHYPE'
  if (name === 'Khype') return 'kHYPE'

  return formatPascal(name)
}

export const formatTinyAmount = (
  amount: string,
  isRounded?: boolean,
  customEpsilon = EPSILON,
): string => {
  if (Number(amount) < customEpsilon) return `<${customEpsilon}`

  if (isRounded) return String(roundAmount(amount))

  return amount
}

export const isBeraChain = (chainId: number | undefined) =>
  chainId === berachain.id
