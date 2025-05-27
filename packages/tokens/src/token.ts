import {
  type CoreDb,
  and,
  coreSchema as cs,
  eq,
  sql,
} from '@oogabooga/database'
import { type Address, type PublicClient, erc20Abi } from 'viem'
import type { TokenListSupportedChain } from './supported-chains'

export class TokenService {
  constructor(readonly db: CoreDb) {}

  async getTokens(chainId: TokenListSupportedChain) {
    // fetch tokens from database
    return this.db
      .select({
        id: cs.tokens.id,
        address: cs.tokens.address,
        chainId: cs.tokens.chainId,
        decimals: cs.tokens.decimals,
        symbol: cs.tokens.symbol,
        name: cs.tokens.name,
        tokenURI: cs.tokens.tokenURI,
        tags: sql<string[]>`ARRAY_AGG(${cs.tags.label})`,
        onTwap: cs.tokens.onTwap,
      })
      .from(cs.tokens)
      .where(eq(cs.tokens.chainId, chainId))
      .leftJoin(cs.tokenTags, eq(cs.tokens.id, cs.tokenTags.tokenId))
      .leftJoin(cs.tags, eq(cs.tokenTags.tagId, cs.tags.id))
      .groupBy(cs.tokens.id)
      .orderBy(cs.tokens.id)
      .then((tokens) =>
        tokens.map((token) => ({
          ...token,
          tags: token.tags.filter((x) => x !== 'NULL'),
        })),
      )
  }

  async getToken(chainId: TokenListSupportedChain, address: Address) {
    // fetch tokens from database
    return this.db
      .select({
        id: cs.tokens.id,
        address: cs.tokens.address,
        chainId: cs.tokens.chainId,
        decimals: cs.tokens.decimals,
        symbol: cs.tokens.symbol,
        name: cs.tokens.name,
        tokenURI: cs.tokens.tokenURI,
        tags: sql<string[]>`ARRAY_AGG(${cs.tags.label})`,
      })
      .from(cs.tokens)
      .where(
        and(eq(cs.tokens.address, address), eq(cs.tokens.chainId, chainId)),
      )
      .leftJoin(cs.tokenTags, eq(cs.tokens.id, cs.tokenTags.tokenId))
      .leftJoin(cs.tags, eq(cs.tokenTags.tagId, cs.tags.id))
      .groupBy(cs.tokens.id)
      .then((tokens) =>
        tokens.map((token) => ({
          ...token,
          tags: token.tags.filter((x) => x !== 'NULL'),
        })),
      )
  }

  async addTokenWithTags({
    chainId,
    client,
    address,
    tokenURI,
    tags,
    onTwap,
  }: {
    chainId: TokenListSupportedChain
    client: PublicClient
    address: Address
    tokenURI: string
    tags: string[]
    onTwap: boolean
  }) {
    await this.addToken({ chainId, client, address, tokenURI, onTwap })
    for (const tag of tags) {
      await this.addTokenTag(chainId, address, tag)
    }
    return this.getToken(chainId, address)
  }

  async addToken({
    chainId,
    client,
    address,
    tokenURI,
    onTwap,
  }: {
    chainId: TokenListSupportedChain
    client: PublicClient
    address: Address
    tokenURI: string
    onTwap: boolean
  }) {
    if (chainId !== client.chain?.id) throw new Error('ChainIds mismatch')

    const [decimals, symbol, name] = await Promise.all([
      client.readContract({
        abi: erc20Abi,
        functionName: 'decimals',
        address: address,
      }),
      client.readContract({
        abi: erc20Abi,
        functionName: 'symbol',
        address: address,
      }),
      client.readContract({
        abi: erc20Abi,
        functionName: 'name',
        address: address,
      }),
    ])

    return this.db
      .insert(cs.tokens)
      .values({
        chainId,
        address,
        decimals,
        symbol,
        name,
        tokenURI,
        onTwap,
      })
      .onConflictDoNothing()
  }

  async removeToken(chainId: TokenListSupportedChain, address: Address) {
    return this.db
      .delete(cs.tokens)
      .where(
        and(eq(cs.tokens.address, address), eq(cs.tokens.chainId, chainId)),
      )
      .returning()
  }

  async removeTokensAll(chainId: TokenListSupportedChain) {
    return this.db
      .delete(cs.tokens)
      .where(and(eq(cs.tokens.chainId, chainId)))
      .returning()
  }

  async addTokenTag(
    chainId: TokenListSupportedChain,
    address: Address,
    label: string,
  ) {
    const [{ id: tokenId }] = await this.db
      .select({ id: cs.tokens.id })
      .from(cs.tokens)
      .where(
        and(eq(cs.tokens.address, address), eq(cs.tokens.chainId, chainId)),
      )
    const [{ id: tagId }] = await this.db
      .select({ id: cs.tags.id })
      .from(cs.tags)
      .where(eq(cs.tags.label, label))

    return this.db
      .insert(cs.tokenTags)
      .values({ tokenId, tagId })
      .onConflictDoNothing()
      .returning()
  }

  async removeTokenTag(
    chainId: TokenListSupportedChain,
    address: Address,
    label: string,
  ) {
    const [{ id: tokenId }] = await this.db
      .select({ id: cs.tokens.id })
      .from(cs.tokens)
      .where(
        and(eq(cs.tokens.address, address), eq(cs.tokens.chainId, chainId)),
      )
    const [{ id: tagId }] = await this.db
      .select({ id: cs.tags.id })
      .from(cs.tags)
      .where(eq(cs.tags.label, label))

    return this.db.insert(cs.tokenTags).values({ tokenId, tagId }).returning()
  }

  async getTags() {
    return this.db.select().from(cs.tags)
  }

  async addTag(label: string) {
    return this.db.insert(cs.tags).values({ label }).returning()
  }

  async renameTag(label: string, newLabel: string) {
    const [{ id: tagId }] = await this.db
      .select({ id: cs.tags.id })
      .from(cs.tags)
      .where(eq(cs.tags.label, label))

    return this.db
      .update(cs.tags)
      .set({
        label: newLabel,
      })
      .where(eq(cs.tags.id, tagId))
      .returning()
  }

  async removeTag(label: string) {
    return this.db.delete(cs.tags).where(eq(cs.tags.label, label)).returning()
  }
}
