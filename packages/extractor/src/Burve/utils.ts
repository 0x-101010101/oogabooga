export function maxClosureId(numTokens: number): number {
  return 2 ** numTokens - 1
}

export function isSingleTokenClosure(cid: number): boolean {
  return !!cid && !(cid & (cid - 1))
}
