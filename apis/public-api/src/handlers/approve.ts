import { tAddress, tBigIntInput, tHex } from '@oogabooga/core'
import { Elysia, t } from '@oogabooga/core/elysia'
import { HONEY_ADDRESS } from 'sushi'
import { erc20Abi } from 'sushi/abi'

import { encodeFunctionData, maxUint256 } from 'viem'
import { CHAIN_ID, ROUTER_ADDRESS } from '~/config'
import { routerProvider } from '~/providers'
import { tBigIntAmount } from '~/utils'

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
      const { token, amount } = query
      const data = encodeFunctionData({
        abi: erc20Abi,
        functionName: 'approve',
        args: [ROUTER_ADDRESS, amount ?? maxUint256],
      })
      // No need to simulate the transaction, just building it is enough
      return {
        tx: {
          to: token,
          data,
        },
      }
    },
    {
      query: t.Object({
        token: tAddress({
          description: 'Token to approve address',
          examples: ['0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B'],
          default: HONEY_ADDRESS[CHAIN_ID],
        }),
        amount: t.Optional(
          tBigIntInput({
            description:
              'Amount to approve, defaults to max uint256 if not provided',
          }),
        ),
      }),
      response: {
        200: t.Object(
          {
            tx: t.Object({
              to: tAddress(),
              data: tHex(),
            }),
          },
          { title: 'Response' },
        ),
      },
      detail: {
        summary: 'Approve Router',
        description:
          'Get the calldata for approving the router to spend your tokens on OBRouter',
      },
    },
  )
  .get(
    '/allowance',
    async ({ query: { token, from }, client }) => {
      const allowance = await client.readContract({
        abi: erc20Abi,
        address: token,
        functionName: 'allowance',
        args: [from, ROUTER_ADDRESS],
      })
      return {
        allowance: allowance.toString(),
      }
    },
    {
      query: t.Object({
        from: tAddress(),
        token: tAddress({
          default: [HONEY_ADDRESS[CHAIN_ID]],
        }),
      }),
      response: {
        200: t.Object({
          allowance: tBigIntAmount({
            description: 'Allowance for the router',
          }),
        }),
      },
      detail: {
        summary: 'Token Allowance',
        description: 'Get the allowance for the OBRouter to spend your tokens',
      },
    },
  )
  .get(
    '/spender',
    () => ({
      address: ROUTER_ADDRESS,
    }),
    {
      response: { 200: t.Object({ address: tAddress() }) },
      detail: {
        summary: 'Router Address',
        description:
          'Get the address of the router to approve spending of your tokens',
      },
    },
  )

export default app
