# Ooga Historical Pricing Service

## Overview
This is the main backend service for populating and storing asset price data into our DB which can then be externally accessed from out `pricing api`. This service uses Drizsle-Orm with postgres for storing asset prices. It also interacts with the OB Router packasge's extractor client for monitoring asset pool on set intervals. Asset Prices are initially calculated and updated in the Router packakge via its Extractor client. This service bootstraps of of this and uses a drizzle wrapper for batch updating asst prices to the database. Price data is updated via listening to the current blockNumber that is exposed from the Extractor package.

## Usage
to this this service there is a script that you can run from the root package.json of this monorepo. Note that this service also depends on the Extractor API. This needs to be started first in order run this suervice. To run run the following commands seperatly. The extractor api is the service that updates the prices from calculating them from the different pool supported by Ooga Booga. 
```
bun run extractor:dev // start extractor
bun run historical-pricing:dev // start pricing api
```

## Concepts

### Historical Pricing Client
The `HistoricalPricingClient` is one of the two main entry points for this service. This client starts the main `Extractor Client` from thr `router` package, which is the entity that tracks and updates supported asset prices. 

```ts
import {} from '@oogabooga/router'
import type { PublicClientConfigChainIds } from '@oogabooga/graph/config'

import {
  HistoricalPriceProvider,
} from '@oogabooga/historical-pricing'
import {
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
  RPC_URL,
} from '../config/config'

const historicalPriceprovider = new HistoricalPriceProvider(
  CHAIN_ID as PublicClientConfigChainIds,
  EXTRACTOR_SERVER as string,
  POOL_UPDATE_INTERVAL(CHAIN_ID),
  REQUESTED_PAIRS_UPDATE_INTERVAL(CHAIN_ID),
  RPC_URL,
)

 await historicalPriceprovider.start()
```

### Price Provider
The `PriceProvider` is  the other main entry point for the historical pricing service. The Priceprovider listens to updates from the `HistoricalPriceClient` and on new data, sorts it and determines the best asset prices. Once this is determined it interacts with a drizzle-wrapper for batch updating entries into our DB. The PriceProvider uses a rough estimation for the blockNumber assocated with the caclulated asset prices by listening to the main block and event filter that runs in the extractor package. Although not perfect, the lastProcessed block stored in the Extractor is a good enough representation of the blovkNumber which represents the given asset price

```ts
import {} from '@oogabooga/router'
import type { PublicClientConfigChainIds } from '@oogabooga/graph/config'

import {
  historicalPriceProvider,
} from './historicalPriceProvider'
import {
  CHAIN_ID,
  BLOCK_PRCOCESS_INTERVAL,
  PRICING_DATABASE_URL,
} from '../config/config'

export const priceProvider = new PriceProvider(
  historicalPriceprovider.extractorClient,
  historicalPriceprovider.logFilter,
  PRICING_DATABASE_URL,
  BLOCK_PRCOCESS_INTERVAL(CHAIN_ID),
)

priceProvider.updatePriceForAllBase()
```

### Drizszle Repository
The `Drizzle repository` is a tailored wrapper around the default drizzle tooling for basic database reads and writes. This wrapper is tailored for the exact needs of the `historical pricing service` in the sense that it makes custom methods for
writing to the db, aswell as reading from it. Since were dealing with lots of price data over short intervals the Drizzle Repositopry is mainly tailored for writing batch updates to our database. There are also custom read methods for things like reading price from block and reading price from block range. The Drizzle Repository is used by the `PriceProvider` for doing DB writes after thhe Price Provider has argregated the prce data that needs to be added for a given block
```ts
import { logger } from '@oogabooga/core/logger'
import { ChainId } from '@oogabooga/graph'
import appConfig from '../src/config/config'
import { PriceHistoryRepository } from '../src/repository/repository'
import type { PriceDataEntry } from '../src/types'

// writing to DB via Drizzlle Repository
async function insertBatch(databaseUrl: string) {
  const repo = new PriceHistoryRepository(
      databaseUrl,
      ChainId.BERACHAIN_BARTIO,
    )
  await repo.addTablesData(
     {
        address: '0x7507c1dc16935b82698e4c63f2746a2fcf994df8',
        block_number: '98698091',
        price: '1.000000000000',
        timestamp: new Date('2025-01-28T13:25:34.226Z'),
        created_at: new Date('2025-01-28T13:25:34.226Z'),
      },
  )

// reading from DB via Drizzlle Repository
async function getByRange(databaseUrl: string) {
  try {
    const repo = new PriceHistoryRepository(
      databaseUrl,
      ChainId.BERACHAIN_BARTIO,
    )
    const results = await repo.getByRange(
      '0x2577d24a26f8fa19c1058a8b0106e2c7303454a4',
      '9876326',
      '9876329',
    )
    logger.info('[PriceRepository]: Batch insert successful')
    return results
  } catch (error) {
    logger.info('[PriceRepository]: Error during batch insert:', error)
  }
}

}

insertBatch(appConfig.pricingDbUrl)
getByRange(appConfig.pricingDbUrl)

```

### Considerations
This service is not designed for super granular price data for every block. some blocks are skipped. We are not striving for per block data with this service as we dont need that much granmularity internally for the needs we aim to use this service for. So if you are looking for super up to date and granular price data we suggest you using a service like Pyth.