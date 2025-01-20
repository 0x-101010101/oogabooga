// To prevent unwanted faulty usage (there are multiple types of assimilators) will only add what we need

export const ASSIMILATOR_ABI = [
  {
    inputs: [],
    name: 'oracle',
    outputs: [
      {
        internalType: 'contract IOracle',
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const
