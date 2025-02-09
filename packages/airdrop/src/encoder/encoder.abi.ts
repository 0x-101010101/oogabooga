import { parseAbiItem } from 'viem'

export enum OperationType {
  DISPERSE_ETHER = 0,
  DISPERSE_TOKEN = 1,
  DISPERSE_TOKEN_SIMPLE = 2,
  APPROVE = 3,
  EXEC = 4,
}

export const ABI_PARAMETER = {
  [OperationType.DISPERSE_TOKEN]: parseAbiItem(
    'function disperseToken(IERC20 token, address[] calldata recipients, uint256[] calldata values)',
  ),
  [OperationType.DISPERSE_ETHER]: parseAbiItem(
    'function disperseEther(address[] calldata recipients, uint256[] calldata values)',
  ),
  [OperationType.APPROVE]: parseAbiItem(
    'function approve(address spender, uint256 amount)',
  ),
  [OperationType.EXEC]: parseAbiItem([
    'function exec(UserOperation[] calldata userOps, bytes calldata _signature, address from)',
    'struct UserOperation {address to; uint256 amount; bytes data; }',
  ]),
  [OperationType.DISPERSE_TOKEN_SIMPLE]: parseAbiItem([
    'function disperseTokenSimple(IERC20 token, address[] calldata recipients, uint256[] calldata values)',
  ]),
}
