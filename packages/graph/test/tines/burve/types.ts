import type { Address } from 'viem'
import type { BurveBalances, RToken, VaultMetadata } from '../../../src/tines'

export const testData: {
  pool: {
    address: Address
    closure: {
      cid: number
      balances: BurveBalances
      target: bigint
      multiPool: {
        metadata: {
          address: Address
          tokens: RToken[]
          vaults: VaultMetadata[]
        }
        es: bigint[]
        taxes: number[][]
      }
    }
  }
} = {
  pool: {
    address: '0xa1bed164c12cd9479a1049f97bde5b3d6ec21089',
    closure: {
      cid: 3,
      balances: [
        531572807460286317943n,
        260379362505997961962n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
      ],
      target: 395883382112267583823n,
      multiPool: {
        metadata: {
          address: '0xa1bed164c12cd9479a1049f97bde5b3d6ec21089',
          tokens: [
            {
              name: 'Bridged USDC (Stargate)',
              address: '0x549943e04f40284185054145c6E4e9568C1D3241',
              symbol: 'USDC.e',
              decimals: 6,
            },
            {
              name: 'USDT0',
              address: '0x779Ded0c9e1022225f8E0630b35a9b54bE713736',
              symbol: 'USDT0',
              decimals: 6,
            },
            {
              name: 'HONEY',
              address: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
              symbol: 'HONEY',
              decimals: 18,
            },
            {
              name: 'NECTAR',
              address: '0x1cE0a25D13CE4d52071aE7e02Cf1F6606F4C79d3',
              symbol: 'NECT',
              decimals: 18,
            },
            {
              name: 'USDe',
              address: '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34',
              symbol: 'USDe',
              decimals: 18,
            },
            {
              name: 'USDa',
              address: '0xff12470a969Dd362EB6595FFB44C82c959Fe9ACc',
              symbol: 'USDa',
              decimals: 18,
            },
            {
              name: 'Roots Stable',
              address: '0xEDB5180661F56077292C92Ab40B1AC57A279a396',
              symbol: 'MEAD',
              decimals: 18,
            },
            {
              name: 'Reservoir Stablecoin',
              address: '0x09D4214C03D01F49544C0448DBE3A27f768F2b34',
              symbol: 'rUSD',
              decimals: 18,
            },
            {
              name: 'BYUSD',
              address: '0x688e72142674041f8f6Af4c808a4045cA1D6aC82',
              symbol: 'BYUSD',
              decimals: 6,
            },
          ],
          vaults: [
            {
              address: '0x444868B6e8079ac2c55eea115250f92C2b2c4D14',
              totalAssets: 9796572096642n,
              dolomiteMarketId: 2n,
              hasWithdrawLimit: true,
            },
            {
              address: '0xF2d2d55Daf93b0660297eaA10969eBe90ead5CE8',
              totalAssets: 549025962861n,
              dolomiteMarketId: 5n,
              hasWithdrawLimit: true,
            },
            {
              address: '0x7f2B60fDff1494A0E3e060532c9980d7fad0404B',
              totalAssets: 8399665364450830521135905n,
              dolomiteMarketId: 3n,
              hasWithdrawLimit: true,
            },
            {
              address: '0x474F32Eb1754827C531C16330Db07531e901BcBe',
              totalAssets: 111190982990765049946661n,
              dolomiteMarketId: 19n,
              hasWithdrawLimit: true,
            },
            {
              address: '0xD628b5aBD6829896134FfdAeeA8393dc531A1Efd',
              totalAssets: 13424211441406374044580141n,
              dolomiteMarketId: 14n,
              hasWithdrawLimit: true,
            },
            {
              address: '0x0d1A3CE611CE10b72d4A14DaE2A4443855B6DFc3',
              totalAssets: 3960824452731219719120n,
              dolomiteMarketId: 25n,
              hasWithdrawLimit: true,
            },
            {
              address: '0x82576213872683791B9f779cf788a6D478651C78',
              totalAssets: 25600000000000000n,
              dolomiteMarketId: 0n,
              hasWithdrawLimit: false,
            },
            {
              address: '0x3000C6BF0AAEb813e252B584c4D9a82f99e7a71D',
              totalAssets: 6785645480637964570319198n,
              dolomiteMarketId: 8n,
              hasWithdrawLimit: true,
            },
            {
              address: '0x2948609CdD0ac4110b63165be9D4AADe66bF40F6',
              totalAssets: 31374698711107n,
              dolomiteMarketId: 40n,
              hasWithdrawLimit: true,
            },
          ],
        },
        es: [500n, 500n, 500n, 130n, 500n, 200n, 18n, 150n, 150n],
        taxes: [
          [
            0.0004, 0.0007, 0.0007, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0007, 0.0004, 0.0007, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0007, 0.0007, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
        ],
      },
    },
  },
}

export const burveRPoolTestData: {
  pool: {
    address: Address
    closure: {
      cid: number
      balances: BurveBalances
      target: bigint
      multiPool: {
        metadata: {
          address: Address
          tokens: RToken[]
          vaults: VaultMetadata[]
        }
        es: bigint[]
        taxes: number[][]
      }
    }
  }
} = {
  pool: {
    address: '0xa1bed164c12cd9479a1049f97bde5b3d6ec21089',
    closure: {
      cid: 5,
      balances: [
        5037965918618436112711n, // USDC.e balance at index 0
        0n, // USDT0 at index 1
        4612708026840906730625n, // HONEY balance at index 2
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
        0n,
      ],
      target: 4825318271029973122178n,
      multiPool: {
        metadata: {
          address: '0xa1bed164c12cd9479a1049f97bde5b3d6ec21089',
          tokens: [
            {
              name: 'Bridged USDC (Stargate)',
              address: '0x549943e04f40284185054145c6E4e9568C1D3241',
              symbol: 'USDC.e',
              decimals: 6,
            },
            {
              name: 'USDT0',
              address: '0x779Ded0c9e1022225f8E0630b35a9b54bE713736',
              symbol: 'USDT0',
              decimals: 6,
            },
            {
              name: 'HONEY',
              address: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
              symbol: 'HONEY',
              decimals: 18,
            },
            {
              name: 'NECTAR',
              address: '0x1cE0a25D13CE4d52071aE7e02Cf1F6606F4C79d3',
              symbol: 'NECT',
              decimals: 18,
            },
            {
              name: 'USDe',
              address: '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34',
              symbol: 'USDe',
              decimals: 18,
            },
            {
              name: 'USDa',
              address: '0xff12470a969Dd362EB6595FFB44C82c959Fe9ACc',
              symbol: 'USDa',
              decimals: 18,
            },
            {
              name: 'Roots Stable',
              address: '0xEDB5180661F56077292C92Ab40B1AC57A279a396',
              symbol: 'MEAD',
              decimals: 18,
            },
            {
              name: 'Reservoir Stablecoin',
              address: '0x09D4214C03D01F49544C0448DBE3A27f768F2b34',
              symbol: 'rUSD',
              decimals: 18,
            },
            {
              name: 'BYUSD',
              address: '0x688e72142674041f8f6Af4c808a4045cA1D6aC82',
              symbol: 'BYUSD',
              decimals: 6,
            },
          ],
          vaults: [
            {
              address: '0x444868B6e8079ac2c55eea115250f92C2b2c4D14',
              totalAssets: 9796572096642n,
              dolomiteMarketId: 2n,
              hasWithdrawLimit: true,
            },
            {
              address: '0xF2d2d55Daf93b0660297eaA10969eBe90ead5CE8',
              totalAssets: 549025962861n,
              dolomiteMarketId: 5n,
              hasWithdrawLimit: true,
            },
            {
              address: '0x7f2B60fDff1494A0E3e060532c9980d7fad0404B',
              totalAssets: 8399665364450830521135905n,
              dolomiteMarketId: 3n,
              hasWithdrawLimit: true,
            },
            {
              address: '0x474F32Eb1754827C531C16330Db07531e901BcBe',
              totalAssets: 111190982990765049946661n,
              dolomiteMarketId: 19n,
              hasWithdrawLimit: true,
            },
            {
              address: '0xD628b5aBD6829896134FfdAeeA8393dc531A1Efd',
              totalAssets: 13424211441406374044580141n,
              dolomiteMarketId: 14n,
              hasWithdrawLimit: true,
            },
            {
              address: '0x0d1A3CE611CE10b72d4A14DaE2A4443855B6DFc3',
              totalAssets: 3960824452731219719120n,
              dolomiteMarketId: 25n,
              hasWithdrawLimit: true,
            },
            {
              address: '0x82576213872683791B9f779cf788a6D478651C78',
              totalAssets: 2560000000000000n,
              dolomiteMarketId: 0n,
              hasWithdrawLimit: false,
            },
            {
              address: '0x3000C6BF0AAEb813e252B584c4D9a82f99e7a71D',
              totalAssets: 6785645480637964570319198n,
              dolomiteMarketId: 8n,
              hasWithdrawLimit: true,
            },
            {
              address: '0x2948609CdD0ac4110b63165be9D4AADe66bF40F6',
              totalAssets: 31374698711107n,
              dolomiteMarketId: 40n,
              hasWithdrawLimit: true,
            },
          ],
        },
        es: [500n, 500n, 500n, 130n, 500n, 200n, 18n, 150n, 150n],
        taxes: [
          [
            0.0004, 0.0007, 0.0007, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0007, 0.0004, 0.0007, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0007, 0.0007, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
          [
            0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004, 0.0004,
            0.0004,
          ],
        ],
      },
    },
  },
}
