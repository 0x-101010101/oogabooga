import type { AbiParametersToPrimitiveTypes } from 'abitype'
import type { Hex } from 'viem'
import type { ABI_PARAMETER } from './encoder.abi'

export type ABIType = typeof ABI_PARAMETER
export type OperationUsed = keyof typeof ABI_PARAMETER
export type ABIParametersType<TOperationType extends OperationUsed> =
  AbiParametersToPrimitiveTypes<ABIType[TOperationType]['inputs']>

export type RouterCommand = {
  type: OperationUsed
  encodedInput: Hex
}
