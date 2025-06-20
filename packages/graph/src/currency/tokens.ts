import { OB_STATIC_IMAGE_URL } from '../config/static-image-address.js'
import { Token } from './Token.js'
import type { TokenTag } from './Type'
import {
  AHONEY_ADDRESS,
  AWBTC_ADDRESS,
  AWETH_ADDRESS,
  BHONEY_ADDRESS,
  BURR_ADDRESS,
  BYUSD_ADDRESS,
  DAI_ADDRESS,
  FBERA_ADDRESS,
  HONEY_ADDRESS,
  IBERA_ADDRESS,
  IBGT_ADDRESS,
  LBGT_ADDRESS,
  MIM_ADDRESS,
  NECT_ADDRESS,
  OOGA_ADDRESS,
  ORIBGT_ADDRESS,
  OSBGT_ADDRESS,
  STDYDX_ADDRESS,
  TOOGA_ADDRESS,
  USDC_ADDRESS,
  USDT0_ADDRESS,
  USDT_ADDRESS,
  WBERA_ADDRESS,
  WBTC_ADDRESS,
  WEHONEY_ADDRESS,
  WEIBERA_ADDRESS,
  WENECT_ADDRESS,
  WETH_ADDRESS,
  WEWBERA_LEND_ADDRESS,
  WEWBERA_LST_ADDRESS,
  WEWGBERA_ADDRESS,
  WGBERA_ADDRESS,
  WHYPE_ADDRESS,
  YBERA_ADDRESS,
} from './token-addresses.js'

function addressMapToTokenMap(
  {
    decimals,
    symbol,
    name,
    tokenURI,
    tags,
  }: {
    decimals: number | string
    symbol?: string | undefined
    name?: string | undefined
    tokenURI?: string
    tags?: TokenTag[]
  },
  map: Record<number | string, string>,
) {
  return Object.fromEntries(
    Object.entries(map).map(([chainId, address]) => [
      chainId,
      new Token({
        chainId,
        address,
        decimals,
        symbol,
        name,
        tokenURI,
        tags,
      }),
    ]),
  )
}

export const WBTC = addressMapToTokenMap(
  {
    decimals: 8,
    symbol: 'WBTC',
    name: 'Wrapped BTC',
    tokenURI: `${OB_STATIC_IMAGE_URL}/btc.png`,
    tags: ['bluechip'],
  },
  WBTC_ADDRESS,
) as Record<keyof typeof WBTC_ADDRESS, Token>

export const AWBTC = addressMapToTokenMap(
  {
    decimals: 8,
    symbol: 'aWBTC',
    name: 'WBTC aToken',
    tokenURI: `${OB_STATIC_IMAGE_URL}/btc.png`,
  },
  AWBTC_ADDRESS,
) as Record<keyof typeof AWBTC_ADDRESS, Token>

export const STDYDX = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'stDYDX',
    name: 'Union Bridged stDYDX',
    tokenURI: `${OB_STATIC_IMAGE_URL}/stdydx.png`,
  },
  STDYDX_ADDRESS,
) as Record<keyof typeof STDYDX_ADDRESS, Token>

export const FBERA = addressMapToTokenMap(
  {
    symbol: 'fBERA',
    name: 'Fake Bera',
    decimals: 18,
    tokenURI: `${OB_STATIC_IMAGE_URL}/fbera.png`,
  },
  FBERA_ADDRESS,
) as Record<keyof typeof FBERA_ADDRESS, Token>

export const OOGA = addressMapToTokenMap(
  {
    symbol: 'OOGA',
    name: 'OogaBooga Token',
    decimals: 18,
    tokenURI: `${OB_STATIC_IMAGE_URL}/ooga.png`,
    tags: ['bluechip', 'featured'],
  },
  OOGA_ADDRESS,
) as Record<keyof typeof OOGA_ADDRESS, Token>
/*
 * Meant only for internal testing purposes
 * */

export const TOOGA = addressMapToTokenMap(
  {
    symbol: 'TOOGA',
    name: 'Test OogaBooga Token',
    decimals: 18,
    tokenURI: `${OB_STATIC_IMAGE_URL}/ooga.png`,
    tags: ['featured'],
  },
  TOOGA_ADDRESS,
) as Record<keyof typeof TOOGA_ADDRESS, Token>

export const WEHONEY = addressMapToTokenMap(
  {
    symbol: 'weHONEY',
    name: 'webera-vault-honey',
    decimals: 18,
  },
  WEHONEY_ADDRESS,
) as Record<keyof typeof WEHONEY_ADDRESS, Token>

export const WENECT = addressMapToTokenMap(
  {
    symbol: 'weNECT',
    name: 'webera-vault-nect',
    decimals: 18,
  },
  WENECT_ADDRESS,
) as Record<keyof typeof WENECT_ADDRESS, Token>

export const WEWBERA_LEND = addressMapToTokenMap(
  {
    symbol: 'weWBERA',
    name: 'webera-vault-wbera',
    decimals: 18,
  },
  WEWBERA_LEND_ADDRESS,
) as Record<keyof typeof WEWBERA_LEND_ADDRESS, Token>

export const WEWBERA_LST = addressMapToTokenMap(
  {
    symbol: 'weWBERA',
    name: 'webera-vault-wbera',
    decimals: 18,
  },
  WEWBERA_LST_ADDRESS,
) as Record<keyof typeof WEWBERA_LST_ADDRESS, Token>

export const WEIBERA = addressMapToTokenMap(
  {
    symbol: 'weiBERA',
    name: 'webera-vault-ibera',
    decimals: 18,
  },
  WEIBERA_ADDRESS,
) as Record<keyof typeof WEIBERA_ADDRESS, Token>

export const WEWGBERA = addressMapToTokenMap(
  {
    symbol: 'wewgBERA',
    name: 'webera-vault-wgbera',
    decimals: 18,
  },
  WEWGBERA_ADDRESS,
) as Record<keyof typeof WEWGBERA_ADDRESS, Token>

export const WGBERA = addressMapToTokenMap(
  {
    symbol: 'wgBERA',
    name: 'Wrapped gBERA',
    decimals: 18,
  },
  WGBERA_ADDRESS,
) as Record<keyof typeof WGBERA_ADDRESS, Token>

export const WETH = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'WETH',
    name: 'Wrapped Ether',
    tokenURI: `${OB_STATIC_IMAGE_URL}/eth.png`,
    tags: ['bluechip'],
  },
  WETH_ADDRESS,
) as Record<keyof typeof WETH_ADDRESS, Token>

export const AWETH = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'aWETH',
    name: 'WETH aToken',
    tokenURI: `${OB_STATIC_IMAGE_URL}/eth.png`,
  },
  AWETH_ADDRESS,
) as Record<keyof typeof AWETH_ADDRESS, Token>

export const WBERA = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'WBERA',
    name: 'Wrapped Bera',
    tokenURI: `${OB_STATIC_IMAGE_URL}/wbera.png`,
    tags: ['bluechip'],
  },
  WBERA_ADDRESS,
) as Record<keyof typeof WBERA_ADDRESS, Token>

export const WHYPE = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'WHYPE',
    name: 'Wrapped Hype',
    tags: ['bluechip'],
  },
  WHYPE_ADDRESS,
) as Record<keyof typeof WHYPE_ADDRESS, Token>

export const WNATIVE = {
  ...WBERA,
  ...WHYPE,
}

export const HONEY: Record<keyof typeof HONEY_ADDRESS, Token> =
  addressMapToTokenMap(
    {
      decimals: 18,
      symbol: 'HONEY',
      name: 'HONEY',
      tokenURI: `${OB_STATIC_IMAGE_URL}/honey.png`,
      tags: ['stablecoins'],
    },
    HONEY_ADDRESS,
  ) as Record<keyof typeof HONEY_ADDRESS, Token>

export const AHONEY: Record<keyof typeof AHONEY_ADDRESS, Token> =
  addressMapToTokenMap(
    {
      decimals: 18,
      symbol: 'aHONEY',
      name: 'Honey aToken',
      tokenURI: `${OB_STATIC_IMAGE_URL}/honey.png`,
    },
    AHONEY_ADDRESS,
  ) as Record<keyof typeof AHONEY_ADDRESS, Token>

export const BHONEY: Record<keyof typeof BHONEY_ADDRESS, Token> =
  addressMapToTokenMap(
    {
      decimals: 18,
      symbol: 'bHONEY',
      name: 'Honey bToken',
      tokenURI: `${OB_STATIC_IMAGE_URL}/honey.png`,
    },
    BHONEY_ADDRESS,
  ) as Record<keyof typeof BHONEY_ADDRESS, Token>

export const USDC: Record<keyof typeof USDC_ADDRESS, Token> = {
  ...(addressMapToTokenMap(
    {
      decimals: 6,
      symbol: 'USDC.e',
      name: 'Bridged USDC (Stargate)',
      tokenURI: `${OB_STATIC_IMAGE_URL}/usdc.png`,
      tags: ['stablecoins'],
    },
    USDC_ADDRESS,
  ) as Record<keyof typeof USDC_ADDRESS, Token>),
} as const

export const USDT: Record<keyof typeof USDT_ADDRESS, Token> =
  addressMapToTokenMap(
    {
      decimals: 6,
      symbol: 'USDT',
      name: 'Tether USD',
      tokenURI: `${OB_STATIC_IMAGE_URL}/tether.png`,
      tags: ['stablecoins'],
    },
    USDT_ADDRESS,
  ) as Record<keyof typeof USDT_ADDRESS, Token>

export const USDT0: Record<keyof typeof USDT0_ADDRESS, Token> =
  addressMapToTokenMap(
    {
      decimals: 6,
      symbol: 'USDT0',
      name: 'USDT0',
      tokenURI: `${OB_STATIC_IMAGE_URL}/tether.png`,
      tags: ['stablecoins'],
    },
    USDT0_ADDRESS,
  ) as Record<keyof typeof USDT0_ADDRESS, Token>

export const BYUSD: Record<keyof typeof BYUSD_ADDRESS, Token> =
  addressMapToTokenMap(
    {
      decimals: 6,
      symbol: 'BYUSD',
      name: 'BYUSD',
      // TODO: add image when ready
      tokenURI: `${OB_STATIC_IMAGE_URL}/mainnet/byusd.png`,
      tags: ['stablecoins'],
    },
    BYUSD_ADDRESS,
  ) as Record<keyof typeof BYUSD_ADDRESS, Token>

export const DAI = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    tokenURI: `${OB_STATIC_IMAGE_URL}/dai.png`,
    tags: ['stablecoins'],
  },
  DAI_ADDRESS,
) as Record<keyof typeof DAI_ADDRESS, Token>

export const MIM = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'MIM',
    name: 'Magic Internet Money',
    tokenURI: `${OB_STATIC_IMAGE_URL}/magic_internet_money.png`,
    tags: ['stablecoins'],
  },
  MIM_ADDRESS,
) as Record<keyof typeof MIM_ADDRESS, Token>

export const NECT = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'NECT',
    name: 'NECTAR',
    tokenURI: `${OB_STATIC_IMAGE_URL}/nectar.png`,
    tags: ['stablecoins'],
  },
  NECT_ADDRESS,
) as Record<keyof typeof NECT_ADDRESS, Token>

export const BURR = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'BURR',
    name: 'BURR',
    tokenURI: `${OB_STATIC_IMAGE_URL}/burr.png`,
  },
  BURR_ADDRESS,
) as Record<keyof typeof BURR_ADDRESS, Token>

export const ORIBGT = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'oriBGT',
    name: 'Origami iBGT Auto-Compounder',
  },
  ORIBGT_ADDRESS,
) as Record<keyof typeof ORIBGT_ADDRESS, Token>

export const IBGT = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'iBGT',
    name: 'Infrared BGT',
  },
  IBGT_ADDRESS,
) as Record<keyof typeof IBGT_ADDRESS, Token>

export const OSBGT = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'osBGT',
    name: 'OpenState BGT',
  },
  OSBGT_ADDRESS,
) as Record<keyof typeof OSBGT_ADDRESS, Token>

export const IBERA = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'iBERA',
    name: 'Infrared BERA',
  },
  IBERA_ADDRESS,
) as Record<keyof typeof IBERA_ADDRESS, Token>

export const LBGT = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'LBGT',
    name: 'Liquid BGT',
  },
  LBGT_ADDRESS,
) as Record<keyof typeof LBGT_ADDRESS, Token>

export const YBERA = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'YBERA',
    name: 'Bearn BERA',
  },
  YBERA_ADDRESS,
) as Record<keyof typeof YBERA_ADDRESS, Token>
