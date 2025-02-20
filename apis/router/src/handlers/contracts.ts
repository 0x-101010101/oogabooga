import { Elysia } from '@oogabooga/core/elysia'
import { OBRouterAbi } from '@oogabooga/graph/abi'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import { CHAIN_ID } from '../config'

const OBRouter = OB_ROUTER_ADDRESS[CHAIN_ID]
const OBExecutor = OB_EXECUTOR_ADDRESS[CHAIN_ID]

export const contracts = new Elysia().get('/contracts', ({ set }) => {
  set.headers['cache-control'] = 's-maxage=3600, stale-while-revalidate=86400'
  return {
    OBRouter,
    OBExecutor,
    OBRouterAbi,
  }
})
