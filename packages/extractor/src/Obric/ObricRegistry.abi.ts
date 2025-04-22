export const OBRIC_REGISTRY_ABI = [
  {
    inputs: [],
    name: 'getPools',
    outputs: [
      {
        components: [
          {
            internalType: 'address',
            name: 'xToken',
            type: 'address',
          },
          {
            internalType: 'address',
            name: 'yToken',
            type: 'address',
          },
          {
            internalType: 'address',
            name: 'pool',
            type: 'address',
          },
        ],
        internalType: 'struct Registry.PoolRecord[]',
        name: '',
        type: 'tuple[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const
