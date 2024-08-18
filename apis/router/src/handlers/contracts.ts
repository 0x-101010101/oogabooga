import type { Request, Response } from 'express'
import { OBRouterAbi } from 'sushi/abi'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from 'sushi/config'
import { CHAIN_ID } from '../config'

if (CHAIN_ID !== 80084) {
  throw new Error('CHAIN_ID is invalid for 80084')
}

const OBRouter = OB_ROUTER_ADDRESS[CHAIN_ID]
const OBExecutor = OB_EXECUTOR_ADDRESS[CHAIN_ID]

function handler(_req: Request, res: Response) {
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400')

  return res.json({
    OBRouter,
    OBExecutor,
    OBRouterAbi,
  })
}

export default handler
