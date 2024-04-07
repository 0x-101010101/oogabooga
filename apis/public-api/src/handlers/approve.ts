import { zValidator } from '@hono/zod-validator'
import { Address as zAddress } from 'abitype/zod'
import { Hono } from 'hono'
import { erc20Abi } from 'sushi/abi'
import { encodeFunctionData, maxUint256 } from 'viem'
import { z } from 'zod'
import { client } from '~/client'
import { ROUTER_ADDRESS } from '~/config'
import { formatPreparedTx, zBigInt } from '~/utils'

const app = new Hono()

const approveSchema = z.object({
  from: zAddress,
  token: zAddress,
  amount: z.optional(zBigInt),
})

app.get('/', zValidator('query', approveSchema), async (c) => {
  const { token, amount, from: wallet } = c.req.valid('query')

  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: 'approve',
    args: [ROUTER_ADDRESS, amount ?? maxUint256],
  })
  const tx = await client.prepareTransactionRequest({
    account: wallet,
    to: token,
    data,
    chain: null,
  })
  return c.json({ tx: formatPreparedTx(tx) })
})

const allowanceSchema = z.object({
  token: zAddress,
  from: zAddress,
})

app.get('/allowance', zValidator('query', allowanceSchema), async (c) => {
  const { token, from: wallet } = c.req.valid('query')
  const allowance = await client.readContract({
    abi: erc20Abi,
    address: token,
    functionName: 'allowance',
    args: [wallet, ROUTER_ADDRESS],
  })
  return c.json({ allowance: allowance.toString() })
})

app.get('/spender', async (c) => {
  return c.json({ address: ROUTER_ADDRESS })
})

export default app
