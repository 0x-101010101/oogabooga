import {
  CHAIN_ID,
  quoteFetcher,
  quoteProcessor,
  TOKEN_LIST_URL,
} from './config.ts'
import { MetaAggregatorTester } from './scripts/Test.ts'

const metaAggregatorTester: MetaAggregatorTester = new MetaAggregatorTester({
  chainId: CHAIN_ID,
  tokenListUrl: TOKEN_LIST_URL,
  quoteFetcher,
  quoteProcessor,
})

metaAggregatorTester.start()
