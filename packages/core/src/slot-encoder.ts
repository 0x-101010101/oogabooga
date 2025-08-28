import {
  type Address,
  encodePacked,
  type Hex,
  hexToBigInt,
  keccak256,
  numberToHex,
  pad,
  toHex,
} from 'viem'

export class SlotEncoder {
  constructor(private _slot: Hex) {}

  static fromNumber(n: number) {
    return new SlotEncoder(pad(numberToHex(n), { size: 32 }))
  }

  static fromHex(v: Hex) {
    return new SlotEncoder(v)
  }

  incrementSlot(n: bigint) {
    this._slot = toHex(hexToBigInt(this._slot) + n)
    return this
  }

  keccak() {
    this._slot = keccak256(this._slot)
    return this
  }

  encodeSlotNumber(n: bigint): this {
    this._slot = keccak256(
      encodePacked(['uint256', 'bytes32'], [n, this._slot]),
    )
    return this
  }

  encodeSlotAddress(address: Address): this {
    this._slot = keccak256(
      encodePacked(
        ['bytes32', 'bytes32'],
        [pad(address, { size: 32 }), this.slot],
      ),
    )
    return this
  }

  get slot(): Hex {
    return this._slot
  }
}
