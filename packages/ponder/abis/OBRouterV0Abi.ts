export const OBRouterV0Abi = [
  {
    type: 'function',
    name: 'swap',
    inputs: [
      {
        name: 'tokenInfo',
        type: 'tuple',
        internalType: 'struct IOBRouter.swapTokenInfo',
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
          { name: 'outputMin', type: 'uint256', internalType: 'uint256' },
          {
            name: 'outputReceiver',
            type: 'address',
            internalType: 'address',
          },
        ],
      },
      { name: 'pathDefinition', type: 'bytes', internalType: 'bytes' },
      { name: 'executor', type: 'address', internalType: 'address' },
      { name: 'referralCode', type: 'uint32', internalType: 'uint32' },
    ],
    outputs: [{ name: 'amountOut', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'payable',
  },
  {
    type: 'function',
    name: 'swapERC20Permit',
    inputs: [
      {
        name: 'permit',
        type: 'tuple',
        internalType: 'struct IOBRouter.erc20PermitInfo',
        components: [
          { name: 'value', type: 'uint256', internalType: 'uint256' },
          { name: 'deadline', type: 'uint256', internalType: 'uint256' },
          { name: 'v', type: 'uint8', internalType: 'uint8' },
          { name: 'r', type: 'bytes32', internalType: 'bytes32' },
          { name: 's', type: 'bytes32', internalType: 'bytes32' },
        ],
      },
      {
        name: 'tokenInfo',
        type: 'tuple',
        internalType: 'struct IOBRouter.swapTokenInfo',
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
          { name: 'outputMin', type: 'uint256', internalType: 'uint256' },
          {
            name: 'outputReceiver',
            type: 'address',
            internalType: 'address',
          },
        ],
      },
      { name: 'pathDefinition', type: 'bytes', internalType: 'bytes' },
      { name: 'executor', type: 'address', internalType: 'address' },
      { name: 'referralCode', type: 'uint32', internalType: 'uint32' },
    ],
    outputs: [{ name: 'amountOut', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'swapPermit2',
    inputs: [
      {
        name: 'permit2',
        type: 'tuple',
        internalType: 'struct IOBRouter.permit2Info',
        components: [
          {
            name: 'contractAddress',
            type: 'address',
            internalType: 'address',
          },
          { name: 'nonce', type: 'uint256', internalType: 'uint256' },
          { name: 'deadline', type: 'uint256', internalType: 'uint256' },
          { name: 'signature', type: 'bytes', internalType: 'bytes' },
        ],
      },
      {
        name: 'tokenInfo',
        type: 'tuple',
        internalType: 'struct IOBRouter.swapTokenInfo',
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
          { name: 'outputMin', type: 'uint256', internalType: 'uint256' },
          {
            name: 'outputReceiver',
            type: 'address',
            internalType: 'address',
          },
        ],
      },
      { name: 'pathDefinition', type: 'bytes', internalType: 'bytes' },
      { name: 'executor', type: 'address', internalType: 'address' },
      { name: 'referralCode', type: 'uint32', internalType: 'uint32' },
    ],
    outputs: [{ name: 'amountOut', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'event',
    name: 'Swap',
    inputs: [
      {
        name: 'sender',
        type: 'address',
        indexed: false,
        internalType: 'address',
      },
      {
        name: 'inputAmount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'inputToken',
        type: 'address',
        indexed: false,
        internalType: 'address',
      },
      {
        name: 'amountOut',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'outputToken',
        type: 'address',
        indexed: false,
        internalType: 'address',
      },
      {
        name: 'slippage',
        type: 'int256',
        indexed: false,
        internalType: 'int256',
      },
      {
        name: 'referralCode',
        type: 'uint32',
        indexed: false,
        internalType: 'uint32',
      },
    ],
    anonymous: false,
  },
] as const
