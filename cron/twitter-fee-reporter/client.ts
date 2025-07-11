import { sourceChainConfigs } from '@oogabooga/config-manager/config'
import { logger } from '@oogabooga/core/logger'
import type { PonderDb } from '@oogabooga/ponder'
import { obRewards } from '@oogabooga/ponder/ponder-schema'
import { and, eq, gte, sum } from 'drizzle-orm'
import type { TwitterApi, TwitterApiReadWrite } from 'twitter-api-v2'
import type { Address } from 'viem'
import { formatEther } from 'viem'
import { NODE_ENV } from './config'

/**
 * Class representing a base client for interacting with Twitter.
 * @extends EventEmitter
 */
export class Client {
  private twitterWriteClient: TwitterApiReadWrite
  private dryRun: boolean
  private ponderDb: PonderDb
  private oogaToken: Address
  constructor(options: {
    api: TwitterApi
    dryRun: boolean
    ponderDb: PonderDb
  }) {
    this.twitterWriteClient = options.api.readWrite
    this.dryRun = options.dryRun
    this.ponderDb = options.ponderDb
    this.oogaToken = sourceChainConfigs[NODE_ENV][80094].oogaTokenAddress
    logger.info(`Ooga token: ${this.oogaToken}`)
  }

  private async getFees(): Promise<bigint> {
    //get sum of OOG fees for the last 7 days
    const fees = await this.ponderDb
      .select({
        sum: sum(obRewards.amount),
      })
      .from(obRewards)
      .where(
        and(
          eq(obRewards.token, this.oogaToken),
          gte(
            obRewards.timestamp,
            new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          ),
        ),
      )

    logger.info(`Fees: ${fees[0].sum}`)
    return BigInt(fees[0].sum ?? 0n)
  }

  private async createTweet(fees: bigint) {
    const text = `Oogabooga fees for the last 7 days: ${Number.parseFloat(formatEther(fees)).toFixed(2)} OOGA`
    if (this.dryRun) {
      logger.info(`Dry run: Would have created tweet: ${text}`)
      return text
    }
    try {
      const result = await this.twitterWriteClient.v2.tweet({
        text,
      })
      return result
    } catch (error) {
      throw new Error(`Failed to create tweet: ${error}`)
    }
  }

  public async start() {
    const fees = await this.getFees()
    await this.createTweet(fees)
  }
}
