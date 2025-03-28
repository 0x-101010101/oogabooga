import { type Address, encodeFunctionData, parseAbiItem } from 'viem'

export const getTransferEncodedData = (address: Address, amount: bigint) =>
  encodeFunctionData({
    abi: [parseAbiItem('function transfer(address to,uint256 amount) public')],
    functionName: 'transfer',
    args: [address, amount],
  })

export const getTransferAbi = (address: Address, amount: bigint) =>
  ({
    abi: [parseAbiItem('function transfer(address to,uint256 amount) public')],
    functionName: 'transfer',
    args: [address, amount],
  }) as const
