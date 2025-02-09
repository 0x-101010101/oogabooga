import { type Hex, encodeAbiParameters } from 'viem'
import { ABI_PARAMETER } from './encoder.abi'
import type {
  ABIParametersType,
  OperationUsed,
  RouterCommand,
} from './encoder.types'

export class RouteBuilder {
  commands: Hex
  inputs: Hex[]

  constructor() {
    this.commands = '0x'
    this.inputs = []
  }

  public addCommand<TOperationType extends OperationUsed>(
    type: TOperationType,
    parameters: ABIParametersType<TOperationType>,
  ): void {
    const command = this.createCommand(type, parameters)
    this.inputs.push(command.encodedInput)
    this.commands = this.commands.concat(
      command.type.toString(16).padStart(2, '0'),
    ) as Hex
  }

  private createCommand<TOperationType extends OperationUsed>(
    type: TOperationType,
    parameters: ABIParametersType<TOperationType>,
  ): RouterCommand {
    const encodedInput = encodeAbiParameters(
      ABI_PARAMETER[type].inputs,
      parameters as any,
    )
    return { type, encodedInput }
  }
}
