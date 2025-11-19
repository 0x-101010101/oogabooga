import { OB_STATIC_IMAGE_URL } from '../config/static-image-address.js'
import { Token } from './Token.js'
import type { TokenTag } from './Type'
import {
  BURR_ADDRESS,
  BYUSD_ADDRESS,
  eWBERA4_ADDRESS,
  HBHYPE_ADDRESS,
  HBUBTC_ADDRESS,
  HBUSDT_ADDRESS,
  HONEY_ADDRESS,
  IBERA_ADDRESS,
  IBGT_ADDRESS,
  KHYPE_ADDRESS,
  LBGT_ADDRESS,
  LHYPE_ADDRESS,
  MIM_ADDRESS,
  NECT_ADDRESS,
  OOGA_ADDRESS,
  ORIBGT_ADDRESS,
  OSBGT_ADDRESS,
  PBERA_ADDRESS,
  PBTC_ADDRESS,
  ST_HYPE_ADDRESS,
  STLBGT_ADDRESS,
  STPBERA_ADDRESS,
  SWBERA_ADDRESS,
  UBTC_ADDRESS,
  USDC_ADDRESS,
  USDT0_ADDRESS,
  WBERA_ADDRESS,
  WBTC_ADDRESS,
  WBYUSD_ADDRESS,
  WEHONEY_ADDRESS,
  WEIBERA_ADDRESS,
  WENECT_ADDRESS,
  WETH_ADDRESS,
  WEWBERA_LEND_ADDRESS,
  WEWBERA_LST_ADDRESS,
  WEWGBERA_ADDRESS,
  WGBERA_ADDRESS,
  WHYPE_ADDRESS,
  WIBGT_ADDRESS,
  WMON_ADDRESS,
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

export const PBTC = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'pBTC',
    name: 'Pegged Bitcoin',
    tags: ['bluechip'],
  },
  PBTC_ADDRESS,
) as Record<keyof typeof PBTC_ADDRESS, Token>

export const WMON = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'WMON',
    name: 'Wrapped MON',
    tags: ['bluechip'],
  },
  WMON_ADDRESS,
) as Record<keyof typeof WMON_ADDRESS, Token>

export const WNATIVE = {
  ...WBERA,
  ...WHYPE,
  ...PBTC,
  ...WMON,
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

export const WIBGT = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'wiBGT',
    name: 'Wrapped Infrared BGT',
  },
  WIBGT_ADDRESS,
) as Record<keyof typeof WIBGT_ADDRESS, Token>

export const WBYUSD = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'WBYUSD',
    name: 'Wrapped BYUSD',
  },
  WBYUSD_ADDRESS,
) as Record<keyof typeof WBYUSD_ADDRESS, Token>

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

export const PBERA = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'PBERA',
    name: 'Paw Bera',
  },
  PBERA_ADDRESS,
) as Record<keyof typeof PBERA_ADDRESS, Token>

export const SWBERA = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'sWBERA',
    name: 'POL Staked WBERA',
  },
  SWBERA_ADDRESS,
) as Record<keyof typeof SWBERA_ADDRESS, Token>

export const STPBERA = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'STPBERA',
    name: 'Staked pBERA',
  },
  STPBERA_ADDRESS,
) as Record<keyof typeof STPBERA_ADDRESS, Token>

export const STLBGT = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'STLBGT',
    name: 'Staked LBGT',
  },
  STLBGT_ADDRESS,
) as Record<keyof typeof STLBGT_ADDRESS, Token>

export const eWBERA4 = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'eWBERA-4',
    name: 'EVK Vault eWBERA-4',
  },
  eWBERA4_ADDRESS,
) as Record<keyof typeof eWBERA4_ADDRESS, Token>

export const ST_HYPE = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'stHYPE',
    name: 'Staked HYPE',
  },
  ST_HYPE_ADDRESS,
) as Record<keyof typeof ST_HYPE_ADDRESS, Token>

export const K_HYPE = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'kHYPE',
    name: 'Kinetiq Staked HYPE',
  },
  KHYPE_ADDRESS,
) as Record<keyof typeof KHYPE_ADDRESS, Token>

export const L_HYPE = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'lHYPE',
    name: 'Looped HYPE',
  },
  LHYPE_ADDRESS,
) as Record<keyof typeof LHYPE_ADDRESS, Token>

export const HB_HYPE = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'hbHYPE',
    name: 'Hyperbeat Ultra HYPE',
  },
  HBHYPE_ADDRESS,
) as Record<keyof typeof HBHYPE_ADDRESS, Token>

export const HB_BTC = addressMapToTokenMap(
  {
    decimals: 8,
    symbol: 'hbBTC',
    name: 'Hyperbeat Ultra uBTC',
  },
  HBUBTC_ADDRESS,
) as Record<keyof typeof HBUBTC_ADDRESS, Token>

export const U_BTC = addressMapToTokenMap(
  {
    decimals: 8,
    symbol: 'uBTC',
    name: 'Unit Bitcoin',
  },
  UBTC_ADDRESS,
) as Record<keyof typeof HBUBTC_ADDRESS, Token>

export const HB_USDT = addressMapToTokenMap(
  {
    decimals: 18,
    symbol: 'hbUSDT',
    name: 'Hyperbeat Ultra USDT0',
  },
  HBUSDT_ADDRESS,
) as Record<keyof typeof HBUSDT_ADDRESS, Token>
