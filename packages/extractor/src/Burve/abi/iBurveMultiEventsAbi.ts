import { getAbiItem, parseAbiItem } from 'viem'
import { iDolomiteMarginAbi } from './IDolomiteMarginAbi'

export const iBurveMultiEventsAbi = [
  parseAbiItem(
    `event EdgeFeeSet(uint8 indexed i,uint8 indexed j,uint128 edgeFeeX128)`,
  ),
  parseAbiItem(
    `event NewClosureBalances(uint16 cid,uint256 targetX128,uint256[16] balances)`,
  ),
  parseAbiItem(
    `event SimplexFeesSet(uint128 defaultEdgeFeeX128,uint128 protocolTakeX128)`,
  ),
  parseAbiItem(
    `event EfficiencyFactorChanged(address indexed admin,address indexed token,uint256 fromEsX128,uint256 toEsX128)`,
  ),
]

export const iDolomiteEventsAbi = [
  getAbiItem({
    abi: iDolomiteMarginAbi,
    name: 'LogDeposit',
  }),
  getAbiItem({
    abi: iDolomiteMarginAbi,
    name: 'LogWithdraw',
  }),
]
