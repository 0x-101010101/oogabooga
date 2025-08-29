import { type Address, parseUnits, zeroAddress } from 'viem'
import { beforeAll, describe, expect, it } from 'vitest'
import { type BinMap, HyperBrickRPool } from '../../src/tines'

const tokenBase = (name: string, address: Address, decimals: number) => ({
  address,
  decimals,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

const binsBackwards = [
  {
    id: 8386219,
    reserveX: 273216450261539n,
    reserveY: 21221266n,
    priceQ128x128: 16146465845338237803995448140n,
    nextForY: 8386218,
    nextForX: 8386220,
  },
  {
    id: 8386220,
    reserveX: 498814376093722125n,
    reserveY: 0n,
    priceQ128x128: 16307930503791620182035402622n,
    nextForY: 8386219,
    nextForX: 8386221,
  },
  {
    id: 8386221,
    reserveX: 545647727319931184n,
    reserveY: 0n,
    priceQ128x128: 16471009808829536383855756648n,
    nextForY: 8386220,
    nextForX: 8386222,
  },
  {
    id: 8386222,
    reserveX: 554198473282442745n,
    reserveY: 0n,
    priceQ128x128: 16635719906917831747694314214n,
    nextForY: 8386221,
    nextForX: 0,
  },
]

const binsForwards = [
  {
    id: 8386219,
    reserveX: 273216450261539n,
    reserveY: 21221266n,
    priceQ128x128: 16146465845338237803995448140n,
    nextForY: 8386218,
    nextForX: 8386220,
  },
  {
    id: 8386218,
    reserveX: 0n,
    reserveY: 18677654n,
    priceQ128x128: 15986599846869542380193513010n,
    nextForY: 8386217,
    nextForX: 8386219,
  },
  {
    id: 8386217,
    reserveX: 0n,
    reserveY: 15796422n,
    priceQ128x128: 15828316680068853841775755455n,
    nextForY: 8386216,
    nextForX: 8386218,
  },
  {
    id: 8386216,
    reserveX: 0n,
    reserveY: 13122363n,
    priceQ128x128: 15671600673335498853243322233n,
    nextForY: 8386215,
    nextForX: 8386217,
  },
  {
    id: 8386215,
    reserveX: 0n,
    reserveY: 10680120n,
    priceQ128x128: 15516436310233167181429031914n,
    nextForY: 8386214,
    nextForX: 8386216,
  },
  {
    id: 8386214,
    reserveX: 0n,
    reserveY: 7973504n,
    priceQ128x128: 15362808227953630872702011796n,
    nextForY: 8386213,
    nextForX: 8386215,
  },
  {
    id: 8386213,
    reserveX: 0n,
    reserveY: 5223409n,
    priceQ128x128: 15210701215795674131388130491n,
    nextForY: 8386212,
    nextForX: 8386214,
  },
  {
    id: 8386212,
    reserveX: 0n,
    reserveY: 10592697n,
    priceQ128x128: 15060100213659083298404089595n,
    nextForY: 8386211,
    nextForX: 8386213,
  },
  {
    id: 8386211,
    reserveX: 0n,
    reserveY: 14745432n,
    priceQ128x128: 14910990310553547820202068906n,
    nextForY: 8386210,
    nextForX: 8386212,
  },
  {
    id: 8386210,
    reserveX: 0n,
    reserveY: 25353398n,
    priceQ128x128: 14763356743122324574457493966n,
    nextForY: 8386209,
    nextForX: 8386211,
  },
  {
    id: 8386209,
    reserveX: 0n,
    reserveY: 29306614n,
    priceQ128x128: 14617184894180519380650984125n,
    nextForY: 8386208,
    nextForX: 8386210,
  },
  {
    id: 8386208,
    reserveX: 0n,
    reserveY: 33473280n,
    priceQ128x128: 14472460291267840970941568441n,
    nextForY: 8386207,
    nextForX: 8386209,
  },
  {
    id: 8386207,
    reserveX: 0n,
    reserveY: 38083400n,
    priceQ128x128: 14329168605215684129645117268n,
    nextForY: 8386206,
    nextForX: 8386208,
  },
  {
    id: 8386206,
    reserveX: 0n,
    reserveY: 42694575n,
    priceQ128x128: 14187295648728400128361502246n,
    nextForY: 8386205,
    nextForX: 8386207,
  },
  {
    id: 8386205,
    reserveX: 0n,
    reserveY: 47307734n,
    priceQ128x128: 14046827374978613988476734897n,
    nextForY: 8386204,
    nextForX: 8386206,
  },
  {
    id: 8386204,
    reserveX: 0n,
    reserveY: 52231069n,
    priceQ128x128: 13907749876216449493541321680n,
    nextForY: 8386203,
    nextForX: 8386205,
  },
  {
    id: 8386203,
    reserveX: 0n,
    reserveY: 56603462n,
    priceQ128x128: 13770049382392524251031011564n,
    nextForY: 8386202,
    nextForX: 8386204,
  },
  {
    id: 8386202,
    reserveX: 0n,
    reserveY: 56621812n,
    priceQ128x128: 13633712259794578466367338182n,
    nextForY: 8386201,
    nextForX: 8386203,
  },
  {
    id: 8386201,
    reserveX: 0n,
    reserveY: 27317897n,
    priceQ128x128: 13498725009697602441947859586n,
    nextForY: 8386200,
    nextForX: 8386202,
  },
  {
    id: 8386200,
    reserveX: 0n,
    reserveY: 8780056n,
    priceQ128x128: 13365074267027329150443425333n,
    nextForY: 8386199,
    nextForX: 8386201,
  },
  {
    id: 8386199,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 13232746799036959554894480528n,
    nextForY: 8386198,
    nextForX: 8386200,
  },
  {
    id: 8386198,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 13101729503996989658311366859n,
    nextForY: 8386197,
    nextForX: 8386199,
  },
  {
    id: 8386197,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12972009409898009562684521643n,
    nextForY: 8386196,
    nextForX: 8386198,
  },
  {
    id: 8386196,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12843573673166346101667843211n,
    nextForY: 8386195,
    nextForX: 8386197,
  },
  {
    id: 8386195,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12716409577392421882839448723n,
    nextForY: 8386194,
    nextForX: 8386196,
  },
  {
    id: 8386194,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12590504532071704834494503687n,
    nextForY: 8386193,
    nextForX: 8386195,
  },
  {
    id: 8386193,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12465846071358123598509409591n,
    nextForY: 8386192,
    nextForX: 8386194,
  },
  {
    id: 8386192,
    reserveX: 0n,
    reserveY: 7084257n,
    priceQ128x128: 12342421852829825345058821377n,
    nextForY: 8386191,
    nextForX: 8386193,
  },
  {
    id: 8386191,
    reserveX: 0n,
    reserveY: 1128220n,
    priceQ128x128: 12220219656267153806988932056n,
    nextForY: 8386190,
    nextForX: 8386192,
  },
  {
    id: 8386190,
    reserveX: 0n,
    reserveY: 1128221n,
    priceQ128x128: 12099227382442726541573200056n,
    nextForY: 16777215,
    nextForX: 8386191,
  },
]

describe('HyperBrick', () => {
  let pool: HyperBrickRPool

  beforeAll(async () => {
    const activeId = 8386219
    const binStep = 100
    const baseFactorBps = 10000n

    const binsFMap = binsForwards.reduce((acc: BinMap, b) => {
      const newBin = {} as {
        id: number
        reserveX: bigint
        reserveY: bigint
        priceQ128x128: bigint
        nextForY: number
        nextForX: number
      }

      newBin.id = b.id
      newBin.reserveX = BigInt(b.reserveX)
      newBin.reserveY = BigInt(b.reserveY)
      newBin.priceQ128x128 = BigInt(b.priceQ128x128)
      newBin.nextForX = b.nextForX
      newBin.nextForY = b.nextForY

      acc[newBin.id] = newBin
      return acc
    }, {})

    const binsBMap = binsBackwards.reduce((acc: BinMap, b) => {
      const newBin = {} as {
        id: number
        reserveX: bigint
        reserveY: bigint
        priceQ128x128: bigint
        nextForY: number
        nextForX: number
      }

      newBin.id = b.id
      newBin.reserveX = BigInt(b.reserveX)
      newBin.reserveY = BigInt(b.reserveY)
      newBin.priceQ128x128 = BigInt(b.priceQ128x128)
      newBin.nextForX = b.nextForX
      newBin.nextForY = b.nextForY

      acc[newBin.id] = newBin
      return acc
    }, {})

    pool = new HyperBrickRPool(
      '0x3e909C28046457997E72A810f8cDAFf28BD2275d',
      zeroAddress,
      tokenBase('WHYPE', zeroAddress, 18),
      tokenBase('USDT0', zeroAddress, 6),
      2526799211607000144n,
      550485393n,
      activeId,
      binStep,
      BigInt(baseFactorBps),
      true,
      true,
      binsFMap,
      binsBMap,
    )
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcOutByIn(Number(parseUnits('1', 18)), true)
    expect(value.out).toBe(46652692)
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pool.calcOutByIn(Number(parseUnits('1', 6)), false)
    expect(value.out).toBe(20659866731261436)
  })

  it('should calcInByOut token0->token1', () => {
    const value = pool.calcInByOut(Number(parseUnits('1', 6)), true)
    expect(value.inp).toBe(21287603691369424)
  })

  it('should calcInByOut token1->token0', () => {
    const value = pool.calcInByOut(Number(parseUnits('1', 18)), false)
    expect(value.inp).toBe(48651145)
  })

  it('should calcCurrentPriceWithoutFee token0->token1', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(4.745019846734928e-11)
  })

  it('should calcCurrentPriceWithoutFee token1->token0', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(21074727446.88529)
  })
})
