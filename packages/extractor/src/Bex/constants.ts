export const protocolCmds = {
  MINT_AMBIENT_LIQ_LP: 3,
  MINT_AMBIENT_BASE_LP: 31,
  MINT_AMBIENT_QUOTE_LP: 32,

  BURN_AMBIENT_LIQ_LP: 4,
  BURN_AMBIENT_BASE_LP: 41,
  BURN_AMBIENT_QUOTE_LP: 42,

  HARVEST_LP: 5,
}

type ProtocolCmd = (typeof protocolCmds)[keyof typeof protocolCmds]

export function isValidProtocolCmd(
  protocolCmd: number,
): protocolCmd is ProtocolCmd {
  return Object.values(protocolCmds).includes(protocolCmd as ProtocolCmd)
}
