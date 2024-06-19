import { InvalidSignature } from './InvalidSignature'

export class InvalidGaslessRequestSignature extends InvalidSignature {
  constructor() {
    super('Invalid gasless request signature')
    Object.setPrototypeOf(this, InvalidGaslessRequestSignature.prototype)
  }
}
