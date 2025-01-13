export const OBFeeManagerAbi = [
  {
    type: 'constructor',
    inputs: [
      { name: '_owner', type: 'address', internalType: 'address' },
      { name: '_feeVault', type: 'address', internalType: 'address' },
      { name: '_obRouter', type: 'address', internalType: 'address' },
      {
        name: '_stableToken',
        type: 'address',
        internalType: 'address',
      },
      {
        name: '_rewardToken',
        type: 'address',
        internalType: 'address',
      },
      {
        name: '_oogaRewards',
        type: 'address',
        internalType: 'address',
      },
      { name: '_weth', type: 'address', internalType: 'address' },
    ],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'WETH',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'addApprovedAddress',
    inputs: [{ name: '_address', type: 'address', internalType: 'address' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'convertToken',
    inputs: [
      { name: '_token', type: 'address', internalType: 'address' },
      { name: '_amount', type: 'uint256', internalType: 'uint256' },
      {
        name: '_feeHolder',
        type: 'uint8',
        internalType: 'enum OBFeeManager.FeeHolder',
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
      { name: 'executor', type: 'address', internalType: 'address' },
      { name: 'referralCode', type: 'uint32', internalType: 'uint32' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'feeCollector',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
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
    inputs: [{ name: '_address', type: 'address', internalType: 'address' }],
    outputs: [{ name: '', type: 'bool', internalType: 'bool' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'obRouter',
    inputs: [],
    outputs: [
      { name: '', type: 'address', internalType: 'contract IOBRouter' },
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
    name: 'owner',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'removeApprovedAddress',
    inputs: [{ name: '_address', type: 'address', internalType: 'address' }],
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
    name: 'rewardToken',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'setFeeCollector',
    inputs: [
      {
        name: '_feeCollector',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'setFeeVault',
    inputs: [{ name: '_feeVault', type: 'address', internalType: 'address' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'setObRouter',
    inputs: [{ name: '_obRouter', type: 'address', internalType: 'address' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'stableToken',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'transferOwnership',
    inputs: [{ name: 'newOwner', type: 'address', internalType: 'address' }],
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
  { type: 'error', name: 'InvalidSwapInput', inputs: [] },
  { type: 'error', name: 'InvalidRouterFundsTransfer', inputs: [] },
  {
    type: 'error',
    name: 'NotApprovedAddress',
    inputs: [{ name: 'caller', type: 'address', internalType: 'address' }],
  },
  {
    type: 'error',
    name: 'OwnableInvalidOwner',
    inputs: [{ name: 'owner', type: 'address', internalType: 'address' }],
  },
  {
    type: 'error',
    name: 'OwnableUnauthorizedAccount',
    inputs: [{ name: 'account', type: 'address', internalType: 'address' }],
  },
  {
    type: 'error',
    name: 'UnauthorizedInputToken',
    inputs: [{ name: 'token', type: 'address', internalType: 'address' }],
  },
  {
    type: 'error',
    name: 'UnauthorizedSwapParams',
    inputs: [
      { name: 'receiver', type: 'address', internalType: 'address' },
      { name: 'token', type: 'address', internalType: 'address' },
    ],
  },
  {
    inputs: [
      {
        internalType: 'uint8',
        name: 'commandCode',
        type: 'uint8',
      },
    ],
    name: 'UnknownCommandCode',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'uint8',
        name: 'poolType',
        type: 'uint8',
      },
    ],
    name: 'UnknownPoolType',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'actual',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'expected',
        type: 'address',
      },
    ],
    name: 'CallbackFromUnknownSource',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'int256',
        name: 'amountDelta',
        type: 'int256',
      },
    ],
    name: 'InvalidDeltaAmount',
    type: 'error',
  },
  {
    inputs: [],
    name: 'CallbackFromSwapNotTriggerred',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'to',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'amount',
        type: 'uint256',
      },
    ],
    name: 'NativeTokenTransferFailed',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'uint256',
        name: 'amountZero',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'amountOne',
        type: 'uint256',
      },
    ],
    name: 'InvalidPoolReserves',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'uint8',
        name: 'feeCode',
        type: 'uint8',
      },
    ],
    name: 'InvalidFeeCode',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'uint256',
        name: 'expected',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'received',
        type: 'uint256',
      },
    ],
    name: 'NativeDepositValueMismatch',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'uint256',
        name: 'outputMin',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'outputQuote',
        type: 'uint256',
      },
    ],
    name: 'MinimumOutputGreaterThanQuote',
    type: 'error',
  },
  {
    inputs: [],
    name: 'MinimumOutputIsZero',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'token',
        type: 'address',
      },
    ],
    name: 'SameTokenInAndOut',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'uint256',
        name: 'amountOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'outputMin',
        type: 'uint256',
      },
    ],
    name: 'SlippageExceeded',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'uint32',
        name: 'referralCode',
        type: 'uint32',
      },
    ],
    name: 'ReferralCodeInUse',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'uint64',
        name: 'fee',
        type: 'uint64',
      },
    ],
    name: 'FeeTooHigh',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'uint64',
        name: 'fee',
        type: 'uint64',
      },
    ],
    name: 'InvalidFeeForCode',
    type: 'error',
  },
  {
    inputs: [],
    name: 'NullBeneficiary',
    type: 'error',
  },
  {
    inputs: [],
    name: 'InvalidRouterFundsTransfer',
    type: 'error',
  },
  {
    inputs: [],
    name: 'InvalidNativeValueDepositOnERC20Swap',
    type: 'error',
  },
  {
    inputs: [],
    name: 'InvalidNativeTransfer',
    type: 'error',
  },
] as const
