import { InvalidSignature } from './InvalidSignature'

export class InvalidPermitSignature extends InvalidSignature {
  constructor() {
    super('Invalid permit signature')
    Object.setPrototypeOf(this, InvalidPermitSignature.prototype)
  }
}
