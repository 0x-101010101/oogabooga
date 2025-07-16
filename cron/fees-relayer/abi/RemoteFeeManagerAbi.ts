export const RemoteFeeManagerAbi = [
  {
    type: 'constructor',
    inputs: [
      {
        name: 'owner',
        type: 'address',
        internalType: 'address',
      },
      {
        name: 'params',
        type: 'tuple',
        internalType: 'struct RemoteFeeManager.Config',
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
            name: 'feeCollector',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'weth',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'feeCollectorShare',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'oftContract',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'destinationEid',
            type: 'uint32',
            internalType: 'uint32',
          },
          {
            name: 'destinationReceiver',
            type: 'address',
            internalType: 'address',
          },
        ],
      },
    ],
    stateMutability: 'nonpayable',
  },
  {
    type: 'receive',
    stateMutability: 'payable',
  },
  {
    type: 'function',
    name: 'WETH',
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
    name: 'bridge',
    inputs: [],
    outputs: [],
    stateMutability: 'payable',
  },
  {
    type: 'function',
    name: 'convertFeeVaultToken',
    inputs: [
      {
        name: '_token',
        type: 'address',
        internalType: 'address',
      },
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
      {
        name: 'referralCode',
        type: 'uint32',
        internalType: 'uint32',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'convertRouterToken',
    inputs: [
      {
        name: '_token',
        type: 'address',
        internalType: 'address',
      },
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
      {
        name: 'referralCode',
        type: 'uint32',
        internalType: 'uint32',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'destinationEid',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'uint32',
        internalType: 'uint32',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'destinationReceiver',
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
    name: 'emergencyWithdraw',
    inputs: [
      {
        name: '_token',
        type: 'address',
        internalType: 'address',
      },
      {
        name: '_amount',
        type: 'uint256',
        internalType: 'uint256',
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
    name: 'feeCollectorShare',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'uint256',
        internalType: 'uint256',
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
    name: 'oftContract',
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
    type: 'function',
    name: 'updateConfig',
    inputs: [
      {
        name: 'params',
        type: 'tuple',
        internalType: 'struct RemoteFeeManager.Config',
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
            name: 'feeCollector',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'weth',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'feeCollectorShare',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'oftContract',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'destinationEid',
            type: 'uint32',
            internalType: 'uint32',
          },
          {
            name: 'destinationReceiver',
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
    type: 'error',
    name: 'FailedToRebateNativeFee',
    inputs: [],
  },
  {
    type: 'error',
    name: 'FeeCollectorShareTooHigh',
    inputs: [],
  },
  {
    type: 'error',
    name: 'InsufficientNativeFee',
    inputs: [],
  },
  {
    type: 'error',
    name: 'InvalidSwapInput',
    inputs: [],
  },
  {
    type: 'error',
    name: 'NoTokensToBridge',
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
    name: 'ReentrancyGuardReentrantCall',
    inputs: [],
  },
  {
    type: 'error',
    name: 'UnauthorizedInputToken',
    inputs: [
      {
        name: 'token',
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
