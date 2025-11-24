import { monad } from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { ChainId, LIQUIDITY_PROVIDERS_BY_CHAIN } from '@oogabooga/graph'
import type { PublicAPI } from '@oogabooga/public-api/types'
import { createPublicClient, http } from 'viem'

const { RPC_URL_MONAD } = process.env

const client = createPublicClient({
  transport: http(RPC_URL_MONAD),
  batch: {
    multicall: true,
  },
  chain: monad,
})

const api = treaty<PublicAPI>(
  'https://public-api-monad-dev-development-testnet.up.railway.app',
)

async function call(lp: string) {
  const res = await api.v1.swap.get({
    query: {
      amount: '250000000000000' as unknown as bigint,
      tokenIn: '0x0000000000000000000000000000000000000000',
      tokenOut: '0x754704Bc059F8C67012fEd69BC8A327a5aafb603',
      // tokenOut: '0x3bd359C1119dA7Da1D913D1C4D2B7c461115433A',
      to: '0xc91E7af2E874A2e04183908AdD8b5c3bDb515CFC',
      liquiditySources: lp as any,
      slippage: 0.1,
    },
  })
  if (res.data?.status === 'NoWay') return console.log(lp, 'No way')
  if (!res.data?.hasExecutionParams)
    return console.log(lp, 'has no exec params')
  const { routerAddr, tx } = res.data
  const gasEstimate = await client.estimateGas({
    data: tx.data,
    to: routerAddr,
    value: BigInt(tx.value ?? 0n),
  })
  console.log(lp, gasEstimate < res.data.gas, gasEstimate, res.data.gas)
}

for (const lps of Object.values(LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD])) {
  await call(lps)
}
