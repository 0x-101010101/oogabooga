export const NablaOracleAbi = [
  {
    type: 'function',
    name: 'addressToAsset',
    inputs: [
      {
        name: '_tokenAddress',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: 'asset_',
        type: 'string',
        internalType: 'string',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'assetToPriceFeedId',
    inputs: [
      {
        name: '_asset',
        type: 'string',
        internalType: 'string',
      },
    ],
    outputs: [
      {
        name: 'feedId',
        type: 'bytes32',
        internalType: 'bytes32',
      },
    ],
    stateMutability: 'view',
  },
] as const
