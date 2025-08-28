import { type Address, zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  HyperBeatUSDTVaultRPool,
  type HyperbeatTokenConfig,
} from '../../src/tines'

const tokenBase = (name: string, address: Address, decimals: number) => ({
  address: address,
  decimals,
  chainId: 999,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('HyperBeatUSDTVaultRPool', () => {
  let pool: HyperBeatUSDTVaultRPool
  const USDT = '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb'
  const mTOKEN = '0x5e105266db42f78FA814322Bce7f388B4C2e61eb'

  const usdtTokenConfig: HyperbeatTokenConfig = {
    tokenAddress: USDT,
    dataFeed: '0xCB01C192F223e3c55Ae1E1885A9464131aA985C2',
    fee: 0n,
    stable: true,
    price: 1000109360000000000n,
    decimals: 6,
  }

  const mTokenConfig: HyperbeatTokenConfig = {
    tokenAddress: mTOKEN,
    dataFeed: '0x2812076947e07FF85734afEa2c438BA6dcEb2083',
    fee: 0n,
    stable: false,
    price: 1020292240000000000n,
    decimals: 18,
  }

  beforeEach(() => {
    pool = new HyperBeatUSDTVaultRPool(
      zeroAddress,
      zeroAddress,
      zeroAddress,
      tokenBase('USDT', '0x5d3a1ff2b6bab83b63cd9ad0787074081a52ef34', 6),
      tokenBase('MTOKEN', '0x5e105266db42f78FA814322Bce7f388B4C2e61eb', 18),
      mTOKEN,
      usdtTokenConfig.dataFeed,
      Number(usdtTokenConfig.fee),
      usdtTokenConfig.stable,
      usdtTokenConfig.decimals,
      usdtTokenConfig.price,
      mTokenConfig.price,
      0n,
      50n,
      0n,
      0n,
      true,
    )
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcOutByIn(1000000, true)
    expect(value.out).toBe(980218530330094500)
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pool.calcOutByIn(1000000000000000000, false)
    expect(value.out).toBe(1015079)
  })

  it('should calcCurrentPriceWithoutFee correctly', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(980218530330.0945)
  })

  it('should calcCurrentPriceWithoutFee correctly', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(1.0201806730415962e-12)
  })
})
