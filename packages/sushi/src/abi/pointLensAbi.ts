export const pointLensAbi = [
  {
    type: 'function',
    name: 'getPopulatedPointsInWord',
    inputs: [
      { name: 'pool', type: 'address', internalType: 'address' },
      { name: 'pointBitmapIndex', type: 'int16', internalType: 'int16' },
    ],
    outputs: [
      {
        name: 'populatedpoints',
        type: 'tuple[]',
        internalType: 'struct IPointLens.PopulatedPoint[]',
        components: [
          { name: 'point', type: 'int24', internalType: 'int24' },
          { name: 'liquidityNet', type: 'int128', internalType: 'int128' },
          { name: 'liquidityGross', type: 'uint128', internalType: 'uint128' },
        ],
      },
    ],
    stateMutability: 'view',
  },
] as const
