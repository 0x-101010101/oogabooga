import { reliableFetchJson, safeErrorStr, safeResult } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import {
  type Address,
  type Hex,
  type PrivateKeyAccount,
  encodeFunctionData,
  encodePacked,
  hashTypedData,
  keccak256,
  parseAbiItem,
} from 'viem'
import { OBTradingLedger } from './abi'
import { chainClient } from './chainClient'
import { CONTRACT_DOMAIN, PLAYER_STARTING_VALUE, TWITTER_TOKEN } from './config'

export async function registerPlayer(
  signer: PrivateKeyAccount,
  twitterUsername: string,
  player: Address,
) {
  // Verify address on-chain if not registered
  if (await checkPlayerRegisteredOnChain(player)) {
    // TODO improve error
    return safeErrorStr('Twitter username already registered')
  }

  // Check if twitter is valid
  if (!(await checkTwitterUsername(twitterUsername))) {
    // TODO improve error
    return safeErrorStr('Invalid Twitter username')
  }

  if (!(await checkTwitterUsernameAlreadyRegistered(twitterUsername))) {
    // TODO improve error
    return safeErrorStr('Twitter username already registered')
  }

  // TODO check if twitter id has been registered

  // Return calldata for the player to submit
  return safeResult(
    getSignature(signer, player, twitterUsername, PLAYER_STARTING_VALUE),
  )
}

export type Signature = {
  signature: Hex
  calldata: Hex
  from: Address
  to: Address
}

export const getSignature = async (
  signer: PrivateKeyAccount,
  player: Address,
  twitterUsername: string,
  startingAmount: bigint,
): Promise<Signature> => {
  const hash = hashTypedData({
    domain: {
      name: 'OBTradingLedger',
      version: '1',
      chainId: CONTRACT_DOMAIN.chainId,
      verifyingContract: CONTRACT_DOMAIN.contract,
    },
    types: {
      RegisterUser: [
        { name: 'player', type: 'address' },
        { name: 'hashedTwitterUsername', type: 'bytes32' },
        { name: 'startingAmount', type: 'uint256' },
      ],
    },
    primaryType: 'RegisterUser',
    message: {
      player,
      hashedTwitterUsername: keccak256(
        encodePacked(['string'], [twitterUsername]),
      ),
      startingAmount,
    },
  })

  const signature = await signer.sign({ hash })

  const calldata = encodeFunctionData({
    abi: [
      parseAbiItem(
        'function registerPlayer(string calldata twitterUsername,uint256 startingAmount,address signer,bytes calldata signature) external',
      ),
    ],
    functionName: 'registerPlayer',
    args: [twitterUsername, startingAmount, signer.address, signature],
  })

  return {
    signature,
    calldata,
    from: player,
    to: CONTRACT_DOMAIN.contract,
  }
}

async function checkTwitterUsername(twitterUsername: string) {
  // Query tweet details
  const [_, res] = await reliableFetchJson(
    z.object({
      data: z.object({
        id: z.string(),
        name: z.string(),
        username: z.string(),
      }),
    }),
    new Request(
      `https://api.twitter.com/2/users/by/username/${twitterUsername}`,
      {
        headers: {
          Authorization: `Bearer ${TWITTER_TOKEN}`,
        },
      },
    ),
  )
  return !!res?.data.username
}

async function checkPlayerRegisteredOnChain(player: Address) {
  const [registered] = await chainClient.readContract({
    abi: OBTradingLedger,
    functionName: 'players',
    args: [player],
    address: CONTRACT_DOMAIN.contract,
  })
  return registered
}

async function checkTwitterUsernameAlreadyRegistered(twitterUsername: string) {
  return chainClient.readContract({
    abi: OBTradingLedger,
    functionName: 'registeredTwitterUsernames',
    args: [keccak256(encodePacked(['string'], [twitterUsername]))],
    address: CONTRACT_DOMAIN.contract,
  })
}

export function leaderboard() {
  // Get leaderboard status
}
