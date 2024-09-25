export const BERANAMES_ABI = [
  {
    type: 'function',
    name: 'reverseLookup',
    inputs: [{ name: '_whois', type: 'address', internalType: 'address' }],
    outputs: [{ name: '', type: 'string[][]', internalType: 'string[][]' }],
    stateMutability: 'view',
  },
] as const
