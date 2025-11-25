export const NablaPortalMonadAbi = [
  {
    type: 'function',
    name: 'getRouters',
    inputs: [],
    outputs: [
      {
        name: 'routers_',
        type: 'address[]',
        internalType: 'address[]',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getRouterPools',
    inputs: [
      {
        name: 'router',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: 'assets',
        type: 'address[]',
        internalType: 'address[]',
      },
      {
        name: 'pools',
        type: 'address[]',
        internalType: 'address[]',
      },
    ],
    stateMutability: 'view',
  },
] as const
