import { getDebugClient, safeTry, TokenSlotTracer } from '@oogabooga/core'
import { ChainId } from '@oogabooga/graph'
import { SIMULATION_FROM } from '@oogabooga/graph/config'
import { createPublicClient, http, zeroAddress } from 'viem'
import { berachain } from 'viem/chains'
import { RPC_URL_MAINNET } from '~/config'
import { extractCallAndDecodeError } from '~/utils'

if (import.meta.main) {
  const account = zeroAddress
  const tokenIn = '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce'
  const router = '0xFd88aD4849BA0F729D6fF4bC27Ff948Ab1Ac3dE7'
  const blockNumber = 5885953n
  const data =
    '0xd46cadbc000000000000000000000000fcbd14dc51f0a4d49d5e53c2e0950e0bc26d0dce0000000000000000000000000000000000000000000000001bc16d674ec8000000000000000000000000000069696969696969696969696969696969696969690000000000000000000000000000000000000000000000000a8f6e9850b7613d0000000000000000000000000000000000000000000000000a8cba8431ea657e000000000000000000000000e1c73b54dde8df5eb6472160f3648305be0a28260000000000000000000000000000000000000000000000000000000000000120000000000000000000000000062a2b0eea575f659a1aaf18c1df5d93e05282450000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000020c6969696969696969696969696969696969696969010000000000000000000000000000000000000000000000000a8f6e9850b7613d0000000000000000000000000000000000000000000000000a8803e86da824000000000000000000000000000000000000000000000000000a87ecf22c0c890001FCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce031111094Be03f781C497A489E3cB0287833452cA9B9E80B1b77105a9c79617f1e0e4655d755731bc1d990850000000000000000000000a9549943e04f40284185054145c6E4e9568C1D3241062a2b0eea575f659a1aaf18c1df5d93e0528245edb601610d4f0eCA45Cb04CC576BEd0E547139213720e900062a2b0eea575f659a1aaf18c1df5d93e0528245ffff11A4aFef880F5cE1f63c9fb48F661E27F8B4216401688e72142674041f8f6Af4c808a4045cA1D6aC82062a2b0eea575f659a1aaf18c1df5d93e052824501688e72142674041f8f6Af4c808a4045cA1D6aC8201ffff094Be03f781C497A489E3cB0287833452cA9B9E80B1b77105a9c79617f1e0e4655d755731bc1d990850000000000000000000000a9549943e04f40284185054145c6E4e9568C1D3241062a2b0eea575f659a1aaf18c1df5d93e052824501549943e04f40284185054145c6E4e9568C1D324101ffff0190f79fDEC42351e514C35cD93CB5f1B96558513201062a2b0eea575f659a1aaf18c1df5d93e05282450000000000000000000000000000000000000000'

  const client = createPublicClient({
    chain: berachain,
    transport: http(),
  })

  const tokenSlotTracer = new TokenSlotTracer({
    chainId: ChainId.BERACHAIN,
    debugClient: getDebugClient(ChainId.BERACHAIN, RPC_URL_MAINNET),
  })

  const [errOverride, stateOverrides] =
    await tokenSlotTracer.getUnlimitedBalanceStateOverrides(
      SIMULATION_FROM,
      router,
      tokenIn,
    )
  if (errOverride) {
    console.error(errOverride)
    process.exit(1)
  }

  const [err, res] = await safeTry(
    client.call({
      account: account,
      blockNumber,
      to: router,
      value: 0n,
      data,
      stateOverride: stateOverrides,
    }),
  )

  const res2 = await client.simulateCalls({
    account: account,
    blockNumber,
    calls: [
      {
        to: router,
        value: 0n,
        data,
      },
    ],
    stateOverrides,
    validation: true,
    blockTag: 'latest',
  })

  if (err) {
    const code = await extractCallAndDecodeError(err)
    if (!code) {
      console.error('failed unexpected', code)
    } else {
      console.error('failed', code)
    }
  } else {
    console.log('success', [{ res, res2 }])
  }
}
