export const CURVE_META_REGISTRY_ABI = [
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        name: 'deadline',
        type: 'uint256',
      },
      {
        indexed: true,
        name: 'admin',
        type: 'address',
      },
    ],
    name: 'CommitNewAdmin',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        name: 'admin',
        type: 'address',
      },
    ],
    name: 'NewAdmin',
    type: 'event',
  },
  {
    inputs: [
      {
        name: '_gauge_factory',
        type: 'address',
      },
      {
        name: '_gauge_type',
        type: 'int128',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  {
    inputs: [
      {
        name: '_owner',
        type: 'address',
      },
    ],
    name: 'set_owner',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_registry_handler',
        type: 'address',
      },
    ],
    name: 'add_registry_handler',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_index',
        type: 'uint256',
      },
      {
        name: '_registry_handler',
        type: 'address',
      },
    ],
    name: 'update_registry_handler',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_gauge_factory',
        type: 'address',
      },
      {
        name: '_gauge_type',
        type: 'int128',
      },
    ],
    name: 'update_gauge_data',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_registry_handlers_from_pool',
    outputs: [
      {
        name: '',
        type: 'address[10]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: 'registry_handler',
        type: 'address',
      },
    ],
    name: 'get_base_registry',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_from',
        type: 'address',
      },
      {
        name: '_to',
        type: 'address',
      },
    ],
    name: 'find_pool_for_coins',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_from',
        type: 'address',
      },
      {
        name: '_to',
        type: 'address',
      },
      {
        name: 'i',
        type: 'uint256',
      },
    ],
    name: 'find_pool_for_coins',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_from',
        type: 'address',
      },
      {
        name: '_to',
        type: 'address',
      },
    ],
    name: 'find_pools_for_coins',
    outputs: [
      {
        name: '',
        type: 'address[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_admin_balances',
    outputs: [
      {
        name: '',
        type: 'uint256[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_admin_balances',
    outputs: [
      {
        name: '',
        type: 'uint256[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_balances',
    outputs: [
      {
        name: '',
        type: 'uint256[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_balances',
    outputs: [
      {
        name: '',
        type: 'uint256[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_base_pool',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_base_pool',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_from',
        type: 'address',
      },
      {
        name: '_to',
        type: 'address',
      },
    ],
    name: 'get_coin_indices',
    outputs: [
      {
        name: '',
        type: 'int128',
      },
      {
        name: '',
        type: 'int128',
      },
      {
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_from',
        type: 'address',
      },
      {
        name: '_to',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_coin_indices',
    outputs: [
      {
        name: '',
        type: 'int128',
      },
      {
        name: '',
        type: 'int128',
      },
      {
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_coins',
    outputs: [
      {
        name: '',
        type: 'address[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_coins',
    outputs: [
      {
        name: '',
        type: 'address[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_decimals',
    outputs: [
      {
        name: '',
        type: 'uint256[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_decimals',
    outputs: [
      {
        name: '',
        type: 'uint256[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_fees',
    outputs: [
      {
        name: '',
        type: 'uint256[10]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_fees',
    outputs: [
      {
        name: '',
        type: 'uint256[10]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_gauge',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: 'gauge_idx',
        type: 'uint256',
      },
    ],
    name: 'get_gauge',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: 'gauge_idx',
        type: 'uint256',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_gauge',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_gauge_type',
    outputs: [
      {
        name: '',
        type: 'int128',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: 'gauge_idx',
        type: 'uint256',
      },
    ],
    name: 'get_gauge_type',
    outputs: [
      {
        name: '',
        type: 'int128',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: 'gauge_idx',
        type: 'uint256',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_gauge_type',
    outputs: [
      {
        name: '',
        type: 'int128',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_lp_token',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_lp_token',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_n_coins',
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_n_coins',
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_n_underlying_coins',
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_n_underlying_coins',
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_pool_asset_type',
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_pool_asset_type',
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_token',
        type: 'address',
      },
    ],
    name: 'get_pool_from_lp_token',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_token',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_pool_from_lp_token',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_pool_params',
    outputs: [
      {
        name: '',
        type: 'uint256[20]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_pool_params',
    outputs: [
      {
        name: '',
        type: 'uint256[20]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_pool_name',
    outputs: [
      {
        name: '',
        type: 'string',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_pool_name',
    outputs: [
      {
        name: '',
        type: 'string',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_underlying_balances',
    outputs: [
      {
        name: '',
        type: 'uint256[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_underlying_balances',
    outputs: [
      {
        name: '',
        type: 'uint256[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_underlying_coins',
    outputs: [
      {
        name: '',
        type: 'address[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_underlying_coins',
    outputs: [
      {
        name: '',
        type: 'address[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'get_underlying_decimals',
    outputs: [
      {
        name: '',
        type: 'uint256[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_underlying_decimals',
    outputs: [
      {
        name: '',
        type: 'uint256[8]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_token',
        type: 'address',
      },
    ],
    name: 'get_virtual_price_from_lp_token',
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_token',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'get_virtual_price_from_lp_token',
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'is_meta',
    outputs: [
      {
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'is_meta',
    outputs: [
      {
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
    ],
    name: 'is_registered',
    outputs: [
      {
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_pool',
        type: 'address',
      },
      {
        name: '_handler_id',
        type: 'uint256',
      },
    ],
    name: 'is_registered',
    outputs: [
      {
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'pool_count',
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_index',
        type: 'uint256',
      },
    ],
    name: 'pool_list',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_addr',
        type: 'address',
      },
    ],
    name: 'commit_transfer_ownership',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'accept_transfer_ownership',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'version',
    outputs: [
      {
        name: '',
        type: 'string',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'admin',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'future_admin',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: 'arg0',
        type: 'uint256',
      },
    ],
    name: 'get_registry',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'registry_length',
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'gauge_factory',
    outputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'gauge_type',
    outputs: [
      {
        name: '',
        type: 'int128',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const
