export class InvalidSignature extends Error {
  constructor(msg: string) {
    super(msg)
    Object.setPrototypeOf(this, InvalidSignature.prototype)
  }
}
