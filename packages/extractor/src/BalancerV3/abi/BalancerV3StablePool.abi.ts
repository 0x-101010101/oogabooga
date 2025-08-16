export const BALANCERV3_STABLE_POOL_ABI = [
  // Amplification parameter functions
  {
    inputs: [],
    name: 'getAmplificationParameter',
    outputs: [
      { name: 'value', type: 'uint256' },
      { name: 'isUpdating', type: 'bool' },
      { name: 'precision', type: 'uint256' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getAmplificationState',
    outputs: [
      {
        components: [
          { name: 'startValue', type: 'uint64' },
          { name: 'endValue', type: 'uint64' },
          { name: 'startTime', type: 'uint32' },
          { name: 'endTime', type: 'uint32' },
        ],
        name: 'amplificationState',
        type: 'tuple',
      },
      { name: 'precision', type: 'uint256' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { name: 'rawEndValue', type: 'uint256' },
      { name: 'endTime', type: 'uint256' },
    ],
    name: 'startAmplificationParameterUpdate',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'stopAmplificationParameterUpdate',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  // Pool info
  {
    inputs: [],
    name: 'totalSupply',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'name',
    outputs: [{ name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'symbol',
    outputs: [{ name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'decimals',
    outputs: [{ name: '', type: 'uint8' }],
    stateMutability: 'view',
    type: 'function',
  },
  // Events (these are emitted via VaultAuxiliary)
  {
    anonymous: false,
    inputs: [
      { indexed: false, name: 'startValue', type: 'uint256' },
      { indexed: false, name: 'endValue', type: 'uint256' },
      { indexed: false, name: 'startTime', type: 'uint256' },
      { indexed: false, name: 'endTime', type: 'uint256' },
    ],
    name: 'AmpUpdateStarted',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [{ indexed: false, name: 'currentValue', type: 'uint256' }],
    name: 'AmpUpdateStopped',
    type: 'event',
  },
] as const
