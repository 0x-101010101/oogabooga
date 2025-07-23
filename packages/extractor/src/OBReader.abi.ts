export const OBReaderAbi = [
  {
    type: 'function',
    name: 'getCurveStableNGPool',
    inputs: [
      { name: 'factory', type: 'address', internalType: 'address' },
      { name: 'index', type: 'uint256', internalType: 'uint256' },
    ],
    outputs: [
      {
        name: 'poolInfo',
        type: 'tuple',
        internalType: 'struct OBReader.CurvePoolInfo',
        components: [
          { name: 'isMeta', type: 'bool', internalType: 'bool' },
          { name: 'pool', type: 'address', internalType: 'address' },
          {
            name: 'coinsNumber',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'initialA',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'futureA', type: 'uint256', internalType: 'uint256' },
          {
            name: 'initialATime',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'futureATime',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'fee', type: 'uint256', internalType: 'uint256' },
          {
            name: 'offPegFeeMultiplier',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'coins',
            type: 'address[]',
            internalType: 'address[]',
          },
          {
            name: 'balances',
            type: 'uint256[]',
            internalType: 'uint256[]',
          },
          {
            name: 'poolAssetTypes',
            type: 'uint8[]',
            internalType: 'uint8[]',
          },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getCurveStableNGPoolByAddress',
    inputs: [
      { name: 'poolAddress', type: 'address', internalType: 'address' },
      { name: 'factory', type: 'address', internalType: 'address' },
    ],
    outputs: [
      {
        name: 'poolInfo',
        type: 'tuple',
        internalType: 'struct OBReader.CurvePoolInfo',
        components: [
          { name: 'isMeta', type: 'bool', internalType: 'bool' },
          { name: 'pool', type: 'address', internalType: 'address' },
          {
            name: 'coinsNumber',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'initialA',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'futureA', type: 'uint256', internalType: 'uint256' },
          {
            name: 'initialATime',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'futureATime',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'fee', type: 'uint256', internalType: 'uint256' },
          {
            name: 'offPegFeeMultiplier',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'coins',
            type: 'address[]',
            internalType: 'address[]',
          },
          {
            name: 'balances',
            type: 'uint256[]',
            internalType: 'uint256[]',
          },
          {
            name: 'poolAssetTypes',
            type: 'uint8[]',
            internalType: 'uint8[]',
          },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getCurveStableNGPools',
    inputs: [
      { name: 'factory', type: 'address', internalType: 'address' },
      { name: 'skip', type: 'uint256', internalType: 'uint256' },
      { name: 'limit', type: 'uint256', internalType: 'uint256' },
    ],
    outputs: [
      {
        name: '',
        type: 'tuple[]',
        internalType: 'struct OBReader.CurvePoolInfo[]',
        components: [
          { name: 'isMeta', type: 'bool', internalType: 'bool' },
          { name: 'pool', type: 'address', internalType: 'address' },
          {
            name: 'coinsNumber',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'initialA',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'futureA', type: 'uint256', internalType: 'uint256' },
          {
            name: 'initialATime',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'futureATime',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'fee', type: 'uint256', internalType: 'uint256' },
          {
            name: 'offPegFeeMultiplier',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'coins',
            type: 'address[]',
            internalType: 'address[]',
          },
          {
            name: 'balances',
            type: 'uint256[]',
            internalType: 'uint256[]',
          },
          {
            name: 'poolAssetTypes',
            type: 'uint8[]',
            internalType: 'uint8[]',
          },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getCurveV2Pool',
    inputs: [
      { name: 'factory', type: 'address', internalType: 'address' },
      { name: 'index', type: 'uint256', internalType: 'uint256' },
    ],
    outputs: [
      {
        name: '',
        type: 'tuple',
        internalType: 'struct OBReader.CurveV2PoolInfo',
        components: [
          { name: 'pool', type: 'address', internalType: 'address' },
          {
            name: 'coins',
            type: 'address[2]',
            internalType: 'address[2]',
          },
          {
            name: 'balances',
            type: 'uint256[2]',
            internalType: 'uint256[2]',
          },
          { name: 'A', type: 'uint256', internalType: 'uint256' },
          { name: 'gamma', type: 'uint256', internalType: 'uint256' },
          { name: 'midFee', type: 'uint256', internalType: 'uint256' },
          { name: 'outFee', type: 'uint256', internalType: 'uint256' },
          {
            name: 'feeGamma',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'priceScale',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'precisions',
            type: 'uint256[2]',
            internalType: 'uint256[2]',
          },
          { name: 'D', type: 'uint256', internalType: 'uint256' },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getCurveV2PoolByAddress',
    inputs: [{ name: 'poolAddress', type: 'address', internalType: 'address' }],
    outputs: [
      {
        name: 'poolInfo',
        type: 'tuple',
        internalType: 'struct OBReader.CurveV2PoolInfo',
        components: [
          { name: 'pool', type: 'address', internalType: 'address' },
          {
            name: 'coins',
            type: 'address[2]',
            internalType: 'address[2]',
          },
          {
            name: 'balances',
            type: 'uint256[2]',
            internalType: 'uint256[2]',
          },
          { name: 'A', type: 'uint256', internalType: 'uint256' },
          { name: 'gamma', type: 'uint256', internalType: 'uint256' },
          { name: 'midFee', type: 'uint256', internalType: 'uint256' },
          { name: 'outFee', type: 'uint256', internalType: 'uint256' },
          {
            name: 'feeGamma',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'priceScale',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'precisions',
            type: 'uint256[2]',
            internalType: 'uint256[2]',
          },
          { name: 'D', type: 'uint256', internalType: 'uint256' },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getCurveV2Pools',
    inputs: [
      { name: 'factory', type: 'address', internalType: 'address' },
      { name: 'skip', type: 'uint256', internalType: 'uint256' },
      { name: 'limit', type: 'uint256', internalType: 'uint256' },
    ],
    outputs: [
      {
        name: '',
        type: 'tuple[]',
        internalType: 'struct OBReader.CurveV2PoolInfo[]',
        components: [
          { name: 'pool', type: 'address', internalType: 'address' },
          {
            name: 'coins',
            type: 'address[2]',
            internalType: 'address[2]',
          },
          {
            name: 'balances',
            type: 'uint256[2]',
            internalType: 'uint256[2]',
          },
          { name: 'A', type: 'uint256', internalType: 'uint256' },
          { name: 'gamma', type: 'uint256', internalType: 'uint256' },
          { name: 'midFee', type: 'uint256', internalType: 'uint256' },
          { name: 'outFee', type: 'uint256', internalType: 'uint256' },
          {
            name: 'feeGamma',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'priceScale',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'precisions',
            type: 'uint256[2]',
            internalType: 'uint256[2]',
          },
          { name: 'D', type: 'uint256', internalType: 'uint256' },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getPandaPool',
    inputs: [{ name: 'poolAddr', type: 'address', internalType: 'address' }],
    outputs: [
      {
        name: 'poolInfo',
        type: 'tuple',
        internalType: 'struct OBReader.PandaPoolInfo',
        components: [
          { name: 'pool', type: 'address', internalType: 'address' },
          {
            name: 'pandaToken',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'baseToken',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'minTradeSize',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'buyFee', type: 'uint16', internalType: 'uint16' },
          { name: 'sellFee', type: 'uint16', internalType: 'uint16' },
          {
            name: 'liquidity',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'sqrtPa', type: 'uint256', internalType: 'uint256' },
          { name: 'sqrtPb', type: 'uint256', internalType: 'uint256' },
          {
            name: 'pandaReserve',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'baseReserve',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'totalRaise',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'vestingPeriod',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'graduated', type: 'bool', internalType: 'bool' },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getPandaPools',
    inputs: [
      { name: 'factory', type: 'address', internalType: 'address' },
      { name: 'skip', type: 'uint256', internalType: 'uint256' },
      { name: 'limit', type: 'uint256', internalType: 'uint256' },
    ],
    outputs: [
      {
        name: '',
        type: 'tuple[]',
        internalType: 'struct OBReader.PandaPoolInfo[]',
        components: [
          { name: 'pool', type: 'address', internalType: 'address' },
          {
            name: 'pandaToken',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'baseToken',
            type: 'address',
            internalType: 'address',
          },
          {
            name: 'minTradeSize',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'buyFee', type: 'uint16', internalType: 'uint16' },
          { name: 'sellFee', type: 'uint16', internalType: 'uint16' },
          {
            name: 'liquidity',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'sqrtPa', type: 'uint256', internalType: 'uint256' },
          { name: 'sqrtPb', type: 'uint256', internalType: 'uint256' },
          {
            name: 'pandaReserve',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'baseReserve',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'totalRaise',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'vestingPeriod',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'graduated', type: 'bool', internalType: 'bool' },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getPopulatedTicksInWord',
    inputs: [
      { name: 'pool', type: 'address', internalType: 'address' },
      { name: 'tickBitmapIndex', type: 'int16', internalType: 'int16' },
    ],
    outputs: [
      {
        name: 'populatedTicks',
        type: 'tuple[]',
        internalType: 'struct ITickLens.PopulatedTick[]',
        components: [
          { name: 'tick', type: 'int24', internalType: 'int24' },
          {
            name: 'liquidityNet',
            type: 'int128',
            internalType: 'int128',
          },
          {
            name: 'liquidityGross',
            type: 'uint128',
            internalType: 'uint128',
          },
        ],
      },
    ],
    stateMutability: 'view',
  },
] as const
