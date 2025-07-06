import {
  type Address,
  concat,
  encodePacked,
  type Hex,
  hexToBigInt,
  keccak256,
  maxInt256,
  maxUint256,
  numberToHex,
  pad,
  type StateOverride,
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

// Generic helper functions for slot generation
function getStandardBalanceSlot(address: Address, slot: bigint): Hex {
  return keccak256(
    encodePacked(['bytes32', 'uint256'], [pad(address, { size: 32 }), slot]),
  )
}

function getStandardAllowanceSlot(
  owner: Address,
  recipient: Address,
  slot: bigint,
): Hex {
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

function getCustomSlotWithAddress(address: Address, baseSlot: Hex): Hex {
  return keccak256(
    encodePacked(
      ['bytes32', 'bytes32'],
      [pad(address, { size: 32 }), baseSlot],
    ),
  )
}

// Solady functions (different pattern, keep as is)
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

// Standard ERC20 implementations using generic functions
function getSlotForOZERC20Balance(address: Address) {
  return getStandardBalanceSlot(address, 0n)
}

function getSlotForOZERC20BalanceWithOwner(address: Address) {
  return getStandardBalanceSlot(address, 1n)
}

function getSlotForUSDCBalance(address: Address) {
  return getStandardBalanceSlot(address, 9n)
}

function getSlotForWBTCBalance(address: Address) {
  return getStandardBalanceSlot(address, 5n)
}

function getSlotForUSDT0Balance(address: Address) {
  return getStandardBalanceSlot(address, 51n)
}

function getSlotForWHYPEBalance(address: Address) {
  return getStandardBalanceSlot(address, 3n)
}

function getSlotForOZERC20Allowance(owner: Address, recipient: Address) {
  return getStandardAllowanceSlot(owner, recipient, 1n)
}

function getSlotForOZERC20AllowanceWithOwner(
  owner: Address,
  recipient: Address,
) {
  return getStandardAllowanceSlot(owner, recipient, 2n)
}

function getSlotForUSDCAllowance(owner: Address, recipient: Address) {
  return getStandardAllowanceSlot(owner, recipient, 10n)
}

function getSlotForWBTCAllowance(owner: Address, recipient: Address) {
  return getStandardAllowanceSlot(owner, recipient, 6n)
}

function getSlotForUSDT0Allowance(owner: Address, recipient: Address) {
  return getStandardAllowanceSlot(owner, recipient, 52n)
}

function getSlotForWHYPEAllowance(owner: Address, recipient: Address) {
  return getStandardAllowanceSlot(owner, recipient, 4n)
}

// OpenZeppelin Upgradeable implementations (different pattern)
function getSlotForOZUpERC20Balance(address: Address) {
  const baseSlot: Hex =
    '0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00'
  return getCustomSlotWithAddress(address, baseSlot)
}

function getSlotForOZUpERC20Allowance(owner: Address, recipient: Address) {
  const baseSlot =
    hexToBigInt(
      '0x52c63247e1f47db19d5ce0460030c497f067ca4cebf71ba98eeadabe20bace00',
    ) + 1n
  return getStandardAllowanceSlot(owner, recipient, baseSlot)
}

function getSlotForIBGTBalance(address: Address) {
  return getStandardBalanceSlot(address, 2n)
}

function getSlotForIBGTAllowance(owner: Address, recipient: Address) {
  return getStandardAllowanceSlot(owner, recipient, 3n)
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
        {
          slot: getSlotForIBGTBalance(owner),
          value: numberToHex(balance, { size: 32 }),
        },
        {
          slot: getSlotForIBGTAllowance(owner, approvalRecipient),
          value: numberToHex(allowance, { size: 32 }),
        },
      ],
    },
  ]
}
