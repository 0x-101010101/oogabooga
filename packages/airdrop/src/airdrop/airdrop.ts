import type { ChainId } from 'sushi'
import { obAirdropAbi } from 'sushi/abi'
import { RouteStatus } from 'sushi/tines'
import {
  type Address,
  type EncodeFunctionDataReturnType,
  type Hex,
  encodeFunctionData,
  prepareEncodeFunctionData,
} from 'viem'

const AirdropDisperseEtherEncodeData = prepareEncodeFunctionData({
  abi: obAirdropAbi,
  functionName: 'disperseEther',
})

const AirdropDisperseTokenEncodeData = prepareEncodeFunctionData({
  abi: obAirdropAbi,
  functionName: 'disperseToken',
})

export enum AirDropType {
  DISPERSE_ETHER = 'disperseEther',
  DISPERSE_TOKEN = 'disperseToken',
}

export abstract class AirDropService {
  static async airdrop({
    chainId,
    airdropType,
    tokens,
    recipients,
    sender,
    amounts,
  }: {
    chainId: ChainId
    airdropType: AirDropType
    tokens: Address
    recipients: Address[]
    sender: Address
    amounts: bigint[]
  }) {
    let calldata: EncodeFunctionDataReturnType
    switch (airdropType) {
      case AirDropType.DISPERSE_ETHER: {
        calldata = encodeFunctionData({
          ...AirdropDisperseEtherEncodeData,
          args: [recipients, amounts],
        })
        break
      }
      case AirDropType.DISPERSE_TOKEN: {
        calldata = encodeFunctionData({
          ...AirdropDisperseTokenEncodeData,
          args: [tokens, recipients, amounts],
        })
        break
      }
    }
    const status = calldata ? RouteStatus.Success : RouteStatus.NoWay

    return this.makeOBAridropAPIObject(
      chainId,
      airdropType,
      tokens,
      recipients,
      sender,
      amounts,
      calldata,
      status,
    )
  }

  private static makeOBAridropAPIObject(
    chainId: ChainId,
    airdropType: AirDropType,
    token: Address,
    recipients: Address[],
    sender: Address,
    amounts: bigint[],
    calldata: Hex,
    status: RouteStatus,
  ) {
    return {
      chainId,
      airdropType,
      token,
      recipients,
      sender,
      amounts,
      calldata,
      status,
    }
  }
}
