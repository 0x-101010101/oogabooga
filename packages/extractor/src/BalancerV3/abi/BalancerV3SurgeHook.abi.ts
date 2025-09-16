export const BALANCERV3_SURGE_HOOK_ABI = [
  {
    inputs: [{ internalType: 'address', name: 'pool', type: 'address' }],
    name: 'getMaxSurgeFeePercentage',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'pool', type: 'address' }],
    name: 'getSurgeThresholdPercentage',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getDefaultMaxSurgeFeePercentage',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getDefaultSurgeThresholdPercentage',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'pool', type: 'address' },
      {
        indexed: true,
        internalType: 'address',
        name: 'factory',
        type: 'address',
      },
    ],
    name: 'StableSurgeHookRegistered',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'pool', type: 'address' },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'newMaxSurgeFeePercentage',
        type: 'uint256',
      },
    ],
    name: 'MaxSurgeFeePercentageChanged',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'pool', type: 'address' },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'newSurgeThresholdPercentage',
        type: 'uint256',
      },
    ],
    name: 'ThresholdSurgePercentageChanged',
    type: 'event',
  },
] as const
