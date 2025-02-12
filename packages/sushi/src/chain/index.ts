import { OB_STATIC_IMAGE_URL } from '../config/static-image-address.js'
import type { ChainId } from './constants.js'

const RAW = [
  {
    chainId: 80085,
    explorers: [
      {
        name: 'Beratrail',
        url: 'https://artio.rpc.berachain.com/',
        standard: 'EIP3091',
      },
    ],
    nativeCurrency: {
      decimals: 18,
      name: 'BERA Token',
      symbol: 'BERA',
      tokenURI: `${OB_STATIC_IMAGE_URL}/bera.png`,
    },
    name: 'Berachain',
    shortName: 'bera',
  },
  {
    chainId: 80084,
    explorers: [
      {
        name: 'Beratrail',
        url: 'https://bartio.rpc.berachain.com/',
        standard: 'EIP3091',
      },
    ],
    nativeCurrency: {
      decimals: 18,
      name: 'BERA Token',
      symbol: 'BERA',
      tokenURI: `https://images.oogabooga.io/bera.png`,
    },
    name: 'Berachain',
    shortName: 'bera',
  },
  {
    chainId: 80000,
    explorers: [],
    nativeCurrency: {
      decimals: 18,
      name: 'BERA Token',
      symbol: 'BERA',
      tokenURI: `https://images.oogabooga.io/bera.png`,
    },
    name: 'Berachain',
    shortName: 'bera',
  },
  {
    chainId: 80094,
    explorers: [
      {
        name: 'Beratrail',
        url: 'https://80094.routescan.io',
        standard: 'EIP3091',
      },
    ],
    nativeCurrency: {
      decimals: 18,
      name: 'BERA Token',
      symbol: 'BERA',
      tokenURI: `https://images.oogabooga.io/bera.png`,
    },
    name: 'Berachain',
    shortName: 'bera',
  },
] as const

type Data = (typeof RAW)[number]

export interface Chain {
  name: string
  nativeCurrency: NativeCurrency
  shortName: string
  chainId: number
  explorers?: Explorer[]
  parent?: Parent
}

interface Explorer {
  name: string
  url: string
  standard: Standard
  icon?: string
}

const Standard = {
  Eip3091: 'EIP3091',
  None: 'none',
} as const

type Standard = (typeof Standard)[keyof typeof Standard]

interface NativeCurrency {
  name: string
  symbol: string
  decimals: number
  tokenURI?: string
}

interface Parent {
  type: Type
  chain: string
  bridges?: Bridge[]
}

interface Bridge {
  url: string
}

const Type = {
  L2: 'L2',
  Shard: 'shard',
} as const
type Type = (typeof Type)[keyof typeof Type]

// biome-ignore lint/suspicious/noUnsafeDeclarationMerging: explaination
export class Chain implements Chain {
  public static fromRaw(data: Data) {
    return new Chain(data)
  }
  public static from(chainId: number) {
    return chains[chainId]
  }
  public static fromShortName(shortName: string) {
    const chainId = chainShortNameToChainId[shortName]
    if (!chainId) throw new Error(`Unknown chain short name: ${shortName}`)
    return Chain.from(chainId)
  }
  public static fromChainId(chainId: number) {
    return Chain.from(chainId)
  }
  public static txUrl(chainId: number, txHash: string): string {
    return Chain.fromChainId(chainId)?.getTxUrl(txHash) ?? ''
  }
  public static blockUrl(chainId: number, blockHashOrHeight: string): string {
    return Chain.fromChainId(chainId)?.getBlockUrl(blockHashOrHeight) ?? ''
  }
  public static tokenUrl(chainId: number, tokenAddress: string): string {
    return Chain.fromChainId(chainId)?.getTokenUrl(tokenAddress) ?? ''
  }
  constructor(data: Data) {
    Object.assign(this, data)
  }
  getTxUrl(_txHash: string): string {
    return ''
  }
  getBlockUrl(blockHashOrHeight: string): string {
    if (!this.explorers) return ''
    for (const explorer of this.explorers) {
      if (explorer.standard === Standard.Eip3091) {
        return `${explorer.url}/block/${blockHashOrHeight}`
      }
    }
    return ''
  }
  getTokenUrl(_tokenAddress: string): string {
    return ''
  }
}

export const natives = Object.fromEntries(
  RAW.map((data): [ChainId, NativeCurrency] => [
    data.chainId,
    data.nativeCurrency,
  ]),
)

// Chain Id => Chain mapping
export const chains = Object.fromEntries(
  RAW.map((data): [ChainId, Chain] => [data.chainId, new Chain(data)]),
)

// ChainId array
export const chainIds = RAW.map((chain) => chain.chainId)

// Chain Short Name => Chain Id mapping
export const chainShortNameToChainId = Object.fromEntries(
  RAW.map((data): [string, number] => [data.shortName, data.chainId]),
)

// Chain Id => Short Name mapping
export const chainShortName = Object.fromEntries(
  RAW.map((data): [number, string] => [
    data.chainId,
    Chain.fromRaw(data).shortName,
  ]),
)

// Chain Id => Chain Name mapping
export const chainName = Object.fromEntries(
  RAW.map((data): [number, string] => [data.chainId, Chain.fromRaw(data).name]),
)

export * from './constants.js'
