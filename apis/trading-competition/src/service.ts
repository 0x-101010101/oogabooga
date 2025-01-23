import { reliableFetchJson, safeErrorStr, safeResult } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import {
  type Address,
  type Hex,
  type PrivateKeyAccount,
  encodeFunctionData,
  encodePacked,
  getAddress,
  hashTypedData,
  keccak256,
  parseAbiItem,
} from 'viem'
import { OBTradingLedger } from './abi'
import { chainClient } from './chainClient'
import {
  CONTRACT_DOMAIN,
  STARTING_BALANCE,
  TWITTER_TOKEN,
  signerAccount,
} from './config'
import { oauth } from './oauth'

export async function registerPlayer(
  signer: PrivateKeyAccount,
  twitterUsername: string,
  player: Address,
) {
  // Verify address on-chain if not registered
  if (await checkPlayerRegisteredOnChain(player)) {
    return safeErrorStr('Player address already registered')
  }

  // Check if twitter is valid
  if (!(await checkTwitterUsername(twitterUsername))) {
    return safeErrorStr('Invalid Twitter username')
  }

  if (await checkTwitterUsernameAlreadyRegistered(twitterUsername)) {
    return safeErrorStr('Twitter username already registered')
  }

  // Check if superbera
  if (STARTING_BALANCE.SuperBera.addresses.includes(getAddress(player))) {
    return safeResult({
      signature: await getSignature(
        signer,
        player,
        twitterUsername,
        STARTING_BALANCE.SuperBera.amount,
      ),
      startingBalance: STARTING_BALANCE.SuperBera.amount,
    })
  }

  // Check if gudbera
  if (STARTING_BALANCE.GudBera.addresses.includes(getAddress(player))) {
    return safeResult({
      signature: await getSignature(
        signer,
        player,
        twitterUsername,
        STARTING_BALANCE.GudBera.amount,
      ),
      startingBalance: STARTING_BALANCE.GudBera.amount,
    })
  }

  // Return default amount
  return safeResult({
    signature: await getSignature(
      signer,
      player,
      twitterUsername,
      STARTING_BALANCE.Default.amount,
    ),
    startingBalance: STARTING_BALANCE.Default.amount,
  })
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
      chainId: CONTRACT_DOMAIN.chain.id,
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
  const [err, res] = await reliableFetchJson(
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
  if (err) {
    logger.error('Error checking twitter username', err)
  }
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

export const requestTwitterAuth = async (callbackUrl: string) => {
  const url = 'https://api.x.com/oauth/request_token'
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: oauth.toHeader(
        oauth.authorize({
          method: 'POST',
          url,
          data: {
            oauth_callback: callbackUrl,
          },
        }),
      ).Authorization,
    },
  })
  const body = await res.text()
  // Parsing through url search params
  const data = new URLSearchParams(body).get('oauth_token')
  return {
    url: `https://api.x.com/oauth/authenticate?oauth_token=${data}`,
  }
}

export const registerTwitterUser = async (
  oauth_token: string,
  oauth_verifier: string,
  address: Address,
) => {
  const res = await fetch(
    `https://api.x.com/oauth/access_token?oauth_token=${oauth_token}&oauth_verifier=${oauth_verifier}`,
    {
      method: 'POST',
    },
  )
  if (!res.ok) {
    return safeErrorStr('Invalid oauth token')
  }
  const body = await res.text()
  const params = new URLSearchParams(body)
  const username = params.get('screen_name')

  if (!username) {
    return safeErrorStr('Unexpected error: username not found')
  }

  const [e, calldata] = await registerPlayer(signerAccount, username, address)
  if (e) {
    return safeErrorStr(e)
  }
  return safeResult({
    calldata: calldata.signature,
    username,
    startingBalance: calldata.startingBalance,
  })
}
