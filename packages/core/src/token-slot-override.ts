import {
  type Address,
  type Hex,
  type StateOverride,
  concat,
  encodePacked,
  hexToBigInt,
  keccak256,
  maxInt256,
  maxUint256,
  numberToHex,
  pad,
} from 'viem'

// const testStorage = async () => {
//   await _.parallel(3, tokens, async (token) => {
//     const x = hexToBigInt(
//       (await client.getStorageAt({
//         address: token.address,
//         slot: getSlotForWBERABalance(owner),
//       })) ?? '0x0',
//     )
//     const x1 = hexToBigInt(
//       (await client.getStorageAt({
//         address: token.address,
//         slot: getSlotForOZERC20Balance(owner),
//       })) ?? '0x0',
//     )
//     const x2 = hexToBigInt(
//       (await client.getStorageAt({
//         address: token.address,
//         slot: getSlotForOZUpERC20Balance(owner),
//       })) ?? '0x0',
//     )
//     const y = await client.readContract({
//       abi: erc20Abi,
//       address: token.address,
//       functionName: 'balanceOf',
//       args: [owner],
//     })
//     logger.info(
//       token.symbol,
//       x === y ? 'solady' : x1 === y ? 'oz' : x2 === y ? 'oz-up' : 'failed',
//       token.address,
//     )
//     return [token.symbol, x === y]
//   })
// }

// Solady wbera
function getSlotForSoladyErc20Approval(owner: Address, recipient: Address) {
  const APPROVE_SLOT_SEED: Hex = '0x7f5e9f20'
  const body = concat([owner, pad(APPROVE_SLOT_SEED, { size: 12 }), recipient])
  return keccak256(body)
}

function getSlotForSoladyErc20Balance(owner: Address) {
  const BALANCE_SLOT_SEED: Hex = '0x87a211a2'
  const body = concat([owner, pad(BALANCE_SLOT_SEED, { size: 12 })])
  return keccak256(body)
}

function getSlotForOZERC20Allowance(owner: Address, recipient: Address) {
  const slot = 1n
  return keccak256(
    encodePacked(
      ['bytes32', 'bytes32'],
      [
        pad(recipient, { size: 32 }),
        keccak256(
          encodePacked(
            ['bytes32', 'uint256'],
            [pad(owner, { size: 32 }), slot],
          ),
        ),
      ],
    ),
  )
}

function getSlotForUSDCAllowance(owner: Address, recipient: Address) {
  const slot = 10n
  return keccak256(
    encodePacked(
      ['bytes32', 'bytes32'],
      [
        pad(recipient, { size: 32 }),
        keccak256(
          encodePacked(
            ['bytes32', 'uint256'],
            [pad(owner, { size: 32 }), slot],
          ),
        ),
      ],
    ),
  )
}

function getSlotForOZERC20AllowanceWithOwner(
  owner: Address,
  recipient: Address,
) {
  const slot = 2n
  return keccak256(
    encodePacked(
      ['bytes32', 'bytes32'],
      [
        pad(recipient, { size: 32 }),
        keccak256(
          encodePacked(
            ['bytes32', 'uint256'],
            [pad(owner, { size: 32 }), slot],
          ),
        ),
      ],
    ),
  )
}

function getSlotForOZUpERC20Balance(address: Address) {
  const baseSlot =
    '0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00'
  return keccak256(
    encodePacked(
      ['bytes32', 'bytes32'],
      [pad(address, { size: 32 }), baseSlot],
    ),
  )
}

function getSlotForUSDCBalance(address: Address) {
  const slot = 9n
  return keccak256(
    encodePacked(['bytes32', 'uint256'], [pad(address, { size: 32 }), slot]),
  )
}

function getSlotForOZERC20Balance(address: Address) {
  const slot = 0n
  return keccak256(
    encodePacked(['bytes32', 'uint256'], [pad(address, { size: 32 }), slot]),
  )
}

function getSlotForOZERC20BalanceWithOwner(address: Address) {
  const slot = 1n
  return keccak256(
    encodePacked(['bytes32', 'uint256'], [pad(address, { size: 32 }), slot]),
  )
}

function getSlotForWBTCBalance(address: Address) {
  const slot = 5n
  return keccak256(
    encodePacked(['bytes32', 'uint256'], [pad(address, { size: 32 }), slot]),
  )
}

function getSlotForUSDT0Balance(address: Address) {
  const slot = 51n
  return keccak256(
    encodePacked(['bytes32', 'uint256'], [pad(address, { size: 32 }), slot]),
  )
}

function getSlotForUSDT0Allowance(owner: Address, recipient: Address) {
  const slot = 52n
  return keccak256(
    encodePacked(
      ['bytes32', 'bytes32'],
      [
        pad(recipient, { size: 32 }),
        keccak256(
          encodePacked(
            ['bytes32', 'uint256'],
            [pad(owner, { size: 32 }), slot],
          ),
        ),
      ],
    ),
  )
}

function getSlotForWHYPEBalance(address: Address) {
  const slot = 3n
  return keccak256(
    encodePacked(['bytes32', 'uint256'], [pad(address, { size: 32 }), slot]),
  )
}

function getSlotForWHYPEAllowance(owner: Address, recipient: Address) {
  const slot = 4n
  return keccak256(
    encodePacked(
      ['bytes32', 'bytes32'],
      [
        pad(recipient, { size: 32 }),
        keccak256(
          encodePacked(
            ['bytes32', 'uint256'],
            [pad(owner, { size: 32 }), slot],
          ),
        ),
      ],
    ),
  )
}

function getSlotForWBTCAllowance(owner: Address, recipient: Address) {
  const slot = 6n
  return keccak256(
    encodePacked(
      ['bytes32', 'bytes32'],
      [
        pad(recipient, { size: 32 }),
        keccak256(
          encodePacked(
            ['bytes32', 'uint256'],
            [pad(owner, { size: 32 }), slot],
          ),
        ),
      ],
    ),
  )
}

function getSlotForOZUpERC20Allowance(owner: Address, recipient: Address) {
  const slot =
    hexToBigInt(
      '0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00',
    ) + 1n
  return keccak256(
    encodePacked(
      ['bytes32', 'bytes32'],
      [
        pad(recipient, { size: 32 }),
        keccak256(
          encodePacked(
            ['bytes32', 'uint256'],
            [pad(owner, { size: 32 }), slot],
          ),
        ),
      ],
    ),
  )
}

export function getUnlimitedBalanceStateOverrides(
  owner: Address,
  token: Address,
  approvalRecipient: Address,
  allowance: bigint = maxUint256 - 1n,
  balance: bigint = maxUint256 - 1n,
): StateOverride {
  return [
    {
      address: owner,
      balance,
    },
    {
      address: token,
      stateDiff: [
        {
          slot: getSlotForWHYPEBalance(owner),
          value: numberToHex(balance, { size: 32 }),
        },
        {
          slot: getSlotForWHYPEAllowance(owner, approvalRecipient),
          value: numberToHex(allowance, { size: 32 }),
        },
        {
          slot: getSlotForSoladyErc20Approval(owner, approvalRecipient),
          value: numberToHex(allowance, { size: 32 }),
        },
        {
          slot: getSlotForSoladyErc20Balance(owner),
          value: numberToHex(balance, { size: 32 }),
        },
        {
          slot: getSlotForOZERC20Allowance(owner, approvalRecipient),
          value: numberToHex(allowance, { size: 32 }),
        },
        {
          slot: getSlotForOZERC20Balance(owner),
          value: numberToHex(balance, { size: 32 }),
        },
        {
          slot: getSlotForOZERC20AllowanceWithOwner(owner, approvalRecipient),
          value: numberToHex(allowance, { size: 32 }),
        },
        {
          slot: getSlotForOZERC20BalanceWithOwner(owner),
          value: numberToHex(balance, { size: 32 }),
        },
        {
          slot: getSlotForWBTCBalance(owner),
          value: numberToHex(allowance, { size: 32 }),
        },
        {
          slot: getSlotForWBTCAllowance(owner, approvalRecipient),
          value: numberToHex(allowance, { size: 32 }),
        },

        {
          slot: getSlotForOZUpERC20Allowance(owner, approvalRecipient),
          value: numberToHex(allowance, { size: 32 }),
        },
        {
          slot: getSlotForOZUpERC20Balance(owner),
          value: numberToHex(balance, { size: 32 }),
        },
        {
          slot: getSlotForUSDCAllowance(owner, approvalRecipient),
          value: numberToHex(allowance, { size: 32 }),
        },
        {
          slot: getSlotForUSDCBalance(owner),
          // Avoid the first bit which is used for blacklisting
          value: numberToHex(maxInt256, { size: 32 }),
        },
        {
          slot: getSlotForUSDT0Balance(owner),
          value: numberToHex(balance, { size: 32 }),
        },
        {
          slot: getSlotForUSDT0Allowance(owner, approvalRecipient),
          value: numberToHex(allowance, { size: 32 }),
        },
      ],
    },
  ]
}
