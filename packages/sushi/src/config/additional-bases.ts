import { ChainId } from '../chain/index.js'
import type { Token } from '../currency/Token.js'

// Add additional tokens to check that are equivalent to the token in question
export const ADDITIONAL_BASES: {
  [chainId: number]: { [tokenAddress: string]: Token[] }
} = {
  [ChainId.BERACHAIN_BARTIO]: {
    //   ['0x754B8De5014138875a8432A2632f414C924Cf395']: [
    //     new Token({
    //       chainId: ChainId.BERACHAIN_BARTIO,
    //       address: '0x754B8De5014138875a8432A2632f414C924Cf395',
    //       decimals: 18,
    //       symbol: 'G2',
    //       name: 'G2',
    //     }),
    //   ],
  },
}
