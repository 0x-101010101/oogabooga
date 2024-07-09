import { logger } from '@oogabooga/utils'
import { Extractor } from '@sushiswap/extractor'
import { ADDITIONAL_BASES, BASES_TO_CHECK_TRADES_AGAINST } from 'sushi/config'
import { CHAIN_ID, EXTRACTOR_CONFIG } from './config.js'

const extractor = new Extractor(EXTRACTOR_CONFIG[CHAIN_ID])

// const start = Date.now()
// fetch('https://token-list.sushi.com')
//   .then((res) => res.json() as Promise<TokenList>)
//   .then((tokenList) => {
//     const additional = tokenList.tokens
//       .filter((token) => token.chainId === CHAIN_ID)
//       .map(
//         (token) =>
//           new Token({
//             chainId: token.chainId,
//             address: token.address,
//             decimals: token.decimals,
//             symbol: token.symbol,
//             name: token.name,
//           }),
//       )

//     return extractor.start(BASES_TO_CHECK_TRADES_AGAINST[CHAIN_ID], additional)
//   })
//   .then(() => {
//     const time = Date.now() - start
//     logger.info('Preload complete, took', time * 1000, 'seconds')
//   })
//   .catch((e) => {
//     logger.info('Error fetching tokens to preload')
//     throw e
//   })

// Explicit fail, if start fails
extractor
  .start(
    BASES_TO_CHECK_TRADES_AGAINST[CHAIN_ID],
    Object.values(ADDITIONAL_BASES[CHAIN_ID] ?? []).flat(),
  )
  .catch((err) => {
    logger.error('Failed to start extractor', err)
    return process.exit(1)
  })

export default extractor
