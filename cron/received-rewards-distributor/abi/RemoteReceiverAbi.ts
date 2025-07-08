export const RemoteReceiverAbi = [
  {
    type: 'constructor',
    inputs: [
      {
        name: '_owner',
        type: 'address',
        internalType: 'address',
      },
      {
        name: '_config',
        type: 'tuple',
        internalType: 'struct RemoteReceiver.Configuration',
        components: [
          {
            name: 'feeVault',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'obRouter',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'stableToken',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'oogaToken',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'oogaRewards',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'feeCollector',
            type: 'address',
            internalType: 'address',
          },
        ],
      },
    ],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'addApprovedAddress',
    inputs: [
      {
        name: '_address',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'distribute',
    inputs: [
      {
        name: '_amount',
        type: 'uint256',
        internalType: 'uint256',
      },
      {
        name: '_tokenInfo',
        type: 'tuple[]',
        internalType: 'struct IOBRouter.swapTokenInfo[]',
        components: [
          {
            name: 'inputToken',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'inputAmount',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'outputToken',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'outputQuote',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'outputMin',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'outputReceiver',
            type: 'address',
            internalType: 'address',
          },
        ],
      },
      {
        name: '_pathDefinition',
        type: 'bytes[]',
        internalType: 'bytes[]',
      },
      {
        name: 'executor',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'feeCollector',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'address',
        internalType: 'address',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'feeVault',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'address',
        internalType: 'contract IOBFeeVault',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'isApproved',
    inputs: [
      {
        name: '_address',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'bool',
        internalType: 'bool',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'obRouter',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'address',
        internalType: 'contract IOBRouter',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'oogaRewards',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'address',
        internalType: 'contract IOogaRewards',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'oogaToken',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'address',
        internalType: 'address',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'owner',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'address',
        internalType: 'address',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'removeApprovedAddress',
    inputs: [
      {
        name: '_address',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'renounceOwnership',
    inputs: [],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'setConfig',
    inputs: [
      {
        name: '_config',
        type: 'tuple',
        internalType: 'struct RemoteReceiver.Configuration',
        components: [
          {
            name: 'feeVault',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'obRouter',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'stableToken',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'oogaToken',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'oogaRewards',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'feeCollector',
            type: 'address',
            internalType: 'address',
          },
        ],
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'stableToken',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'address',
        internalType: 'address',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'transferOwnership',
    inputs: [
      {
        name: 'newOwner',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'event',
    name: 'OwnershipTransferred',
    inputs: [
      {
        name: 'previousOwner',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'newOwner',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'RewardsAdded',
    inputs: [
      {
        name: 'oogaAmount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'TokensReceived',
    inputs: [
      {
        name: 'amount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'sender',
        type: 'address',
        indexed: false,
        internalType: 'address',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'TokensSwapped',
    inputs: [
      {
        name: 'stableAmount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'oogaAmount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'error',
    name: 'InsufficientStableBalance',
    inputs: [],
  },
  {
    type: 'error',
    name: 'InvalidSwapInput',
    inputs: [],
  },
  {
    type: 'error',
    name: 'NotApprovedAddress',
    inputs: [
      {
        name: 'caller',
        type: 'address',
        internalType: 'address',
      },
    ],
  },
  {
    type: 'error',
    name: 'OnlyStableTokenCanBeConverted',
    inputs: [],
  },
  {
    type: 'error',
    name: 'OwnableInvalidOwner',
    inputs: [
      {
        name: 'owner',
        type: 'address',
        internalType: 'address',
      },
    ],
  },
  {
    type: 'error',
    name: 'OwnableUnauthorizedAccount',
    inputs: [
      {
        name: 'account',
        type: 'address',
        internalType: 'address',
      },
    ],
  },
  {
    type: 'error',
    name: 'UnauthorizedSwapParams',
    inputs: [
      {
        name: 'receiver',
        type: 'address',
        internalType: 'address',
      },
      {
        name: 'token',
        type: 'address',
        internalType: 'address',
      },
    ],
  },
] as const
