import { Elysia, t } from 'elysia'
import { erc20Abi } from 'sushi/abi'

import { type Address, encodeFunctionData, maxUint256 } from 'viem'
import { ROUTER_ADDRESS } from '~/config'
import { routerProvider } from '~/extractor'
import { tAddress } from '~/utils'

const app = new Elysia({
  prefix: '/approve',
  tags: ['Approve'],
})
  .decorate({
    client: routerProvider.publicClient,
  })
  .get(
    '',
    ({ query }) => {
      const { token, amount, from } = query
      const data = encodeFunctionData({
        abi: erc20Abi,
        functionName: 'approve',
        args: [ROUTER_ADDRESS, amount ? BigInt(amount) : maxUint256],
      })
      // No need to simulate the transaction, just building it is enough
      return {
        tx: {
          from,
          to: token,
          data,
        },
      }
    },
    {
      query: t.Object({
        from: tAddress(),
        token: tAddress(),
        amount: t.Optional(
          t.Numeric({
            description: 'Amount to approve',
            multipleOf: 1,
          }),
        ),
      }),
      response: {
        200: t.Object({
          tx: t.Object({
            from: tAddress(),
            to: tAddress(),
            data: t.String({
              examples: [
                '0x095ea7b300000000000000000000000089fe079d1daea2db9cde973e5adaa8e2228938ea0000000000000000000000000000000000000000000000000000000000000001',
              ],
            }),
          }),
        }),
      },
      detail: {
        summary: 'Approve Router',
        description:
          'Get the calldata for approving the router to spend your tokens',
      },
    },
  )
  .get(
    '/allowance',
    async ({ query, client }) => {
      const { token, from } = query
      const allowance = await client.readContract({
        abi: erc20Abi,
        address: token as Address,
        functionName: 'allowance',
        args: [from as Address, ROUTER_ADDRESS],
      })
      return {
        allowance: Number(allowance),
      }
    },
    {
      query: t.Object({
        from: tAddress(),
        token: tAddress(),
      }),
      response: {
        200: t.Object({
          allowance: t.Numeric({
            description: 'Allowance for the router',
            examples: ['100000000000000000000000000'],
          }),
        }),
      },
      detail: {
        summary: 'Get Allowance',
        description: 'Get the allowance for the router to spend your tokens',
      },
    },
  )
  .get(
    '/spender',
    () => ({
      address: ROUTER_ADDRESS,
    }),
    {
      response: {
        200: t.Object({
          address: tAddress(),
        }),
      },
      detail: {
        summary: 'Router Address',
        description:
          'Get the address of the router to approve spending of your tokens',
      },
    },
  )

export default app
