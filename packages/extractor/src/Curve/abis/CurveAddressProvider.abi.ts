export const CURVE_ADDRESS_PROVIDER_ABI = [
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        name: 'id',
        type: 'uint256',
      },
      {
        indexed: false,
        name: 'addr',
        type: 'address',
      },
      {
        indexed: false,
        name: 'description',
        type: 'string',
      },
    ],
    name: 'NewEntry',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        name: 'id',
        type: 'uint256',
      },
      {
        indexed: false,
        name: 'version',
        type: 'uint256',
      },
    ],
    name: 'EntryModified',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        name: 'id',
        type: 'uint256',
      },
    ],
    name: 'EntryRemoved',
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
    inputs: [],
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
    inputs: [],
    name: 'ids',
    outputs: [
      {
        name: '',
        type: 'uint256[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_id',
        type: 'uint256',
      },
    ],
    name: 'get_address',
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
        name: '_id',
        type: 'uint256',
      },
      {
        name: '_address',
        type: 'address',
      },
      {
        name: '_description',
        type: 'string',
      },
    ],
    name: 'add_new_id',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_ids',
        type: 'uint256[]',
      },
      {
        name: '_addresses',
        type: 'address[]',
      },
      {
        name: '_descriptions',
        type: 'string[]',
      },
    ],
    name: 'add_new_ids',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_id',
        type: 'uint256',
      },
      {
        name: '_new_address',
        type: 'address',
      },
      {
        name: '_new_description',
        type: 'string',
      },
    ],
    name: 'update_id',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_id',
        type: 'uint256',
      },
      {
        name: '_address',
        type: 'address',
      },
    ],
    name: 'update_address',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_id',
        type: 'uint256',
      },
      {
        name: '_description',
        type: 'string',
      },
    ],
    name: 'update_description',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_id',
        type: 'uint256',
      },
    ],
    name: 'remove_id',
    outputs: [
      {
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_ids',
        type: 'uint256[]',
      },
    ],
    name: 'remove_ids',
    outputs: [
      {
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        name: '_new_admin',
        type: 'address',
      },
    ],
    name: 'commit_transfer_ownership',
    outputs: [
      {
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'apply_transfer_ownership',
    outputs: [
      {
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'revert_transfer_ownership',
    outputs: [
      {
        name: '',
        type: 'bool',
      },
    ],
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
    inputs: [],
    name: 'num_entries',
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
        name: 'arg0',
        type: 'uint256',
      },
    ],
    name: 'check_id_exists',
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
        name: 'arg0',
        type: 'uint256',
      },
    ],
    name: 'get_id_info',
    outputs: [
      {
        components: [
          {
            name: 'addr',
            type: 'address',
          },
          {
            name: 'description',
            type: 'string',
          },
          {
            name: 'version',
            type: 'uint256',
          },
          {
            name: 'last_modified',
            type: 'uint256',
          },
        ],
        name: '',
        type: 'tuple',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const
