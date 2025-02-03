# Ooga Booga Historical Pricing API

## Overview
This service is an external api that is used for querying Supported Ooga Booga asset prices through the `historical-pricing` service. This api bootsraps the `ExtractorClient` from the `router` package to calculate prices for all pool base assets, aswell as bootstraping the `PriceProvider` from the `historical-pricing` package which determines the best price for given assets and writes them to an internal OB database which this api reads to for accessing data.

## Description
This API is build with Elysia.js for Bun.js, which is a TypeScript framework with End-to-End Type Safety, type integrity, and exceptional developer experience. It has four main endpoints that can be called in order to intercat with price data stored in our database. Those are `prices/v2/latest` which returns the price of a given asset for the latest blockNumber. `prices/v2/block` which returns the price of a given asset for the for a supplied blockNumber.  `prices/v2/byRange` which returns the prices of given assets between a provided start BlockNumber and end BlockNumber. And lastly `/prices/v2/assets` which returns an array of all the unique assets sorted in the dababase that have price data


## Endpoints
The available endpoints that can be called from the is service are desibed below along with there available query params and respective responses.

### Fetch Price By Latest Block
```GET- /price/v2/latest```

#### Description
this endpoint returns information on the price of a given asset for a given block number stored in the database

##### Parameters
This endpoint's controller implementation is located at `src/apis/pricing-api/src/price/handlers.ts`

| Parameter      | Description                                                                                                   |
|----------------|---------------------------------------------------------------------------------------------------------------|
| assetAddress   | This parameter specifies the asset to query price data for                                                    |

##### Response

###### Success
```json
{
    "id": 11996886,
    "address": "0xd6d83af58a19cd14ef3cf6fe848c9a4d21e5727c",
    "block_number": "10031560",
    "chain_id": "80084",
    "price": "0.143075595194",
    "timestamp": "2025-01-31T14:05:29.935Z",
    "created_at": "2025-01-31T14:05:29.935Z"
}
```

### Fetch Price By BlockNumber
```GET- /price/v2/block```

#### Description
this endpoint returns information on the price of a given asset for a given block, stored in the database

##### Parameters
This endpoint's controller implementation is located at `src/apis/pricing-api/src/price/handlers.ts`

| Parameter      | Description                                                                                                   |
|----------------|---------------------------------------------------------------------------------------------------------------|
| assetAddress   | This parameter specifies the asset to query price data for                                                    |
| blockNumber    | This parameter specifies the blockNumber to query price data for the given asset                               |

##### Response

###### Success
```json
[
  {
    "id": 11996886,
    "address": "0xd6d83af58a19cd14ef3cf6fe848c9a4d21e5727c",
    "block_number": "10031560",
    "chain_id": "80084",
    "price": "0.143075595194",
    "timestamp": "2025-01-31T14:05:29.935Z",
    "created_at": "2025-01-31T14:05:29.935Z"
  },
  {
    "id": 11996886,
    "address": "0xd6d83af58a19cd14ef3cf6fe848c9a4d21e5727c",
    "block_number": "10031561",
    "chain_id": "80084",
    "price": "0.143075595194",
    "timestamp": "2025-01-31T14:05:29.935Z",
    "created_at": "2025-01-31T14:05:29.935Z"
  }
]
```

### Fetch Price By Range
```GET- /price/v2/range```

#### Description
this endpoint returns information on the prices of a given asset inside a range of blockNumbers, stored in the database

##### Parameters
This endpoint's controller implementation is located at `src/apis/pricing-api/src/price/handlers.ts`

| Parameter      | Description                                                                                                   |
|----------------|---------------------------------------------------------------------------------------------------------------|
| assetAddress   | This parameter specifies the asset to query price data for                                                    |
| startBlock    | This parameter specifies the startBlock to query price data for the given asset                                |
| endBlock    | This parameter specifies the endBlock to query price data for the given asset                                    |

##### Response

###### Success
```json
{
    "id": 11996886,
    "address": "0xd6d83af58a19cd14ef3cf6fe848c9a4d21e5727c",
    "block_number": "10031560",
    "chain_id": "80084",
    "price": "0.143075595194",
    "timestamp": "2025-01-31T14:05:29.935Z",
    "created_at": "2025-01-31T14:05:29.935Z"
}
```

### Fetch Supported Assets
```GET- /price/v2/assets```

#### Description
this endpoint returns information on all of the unique assets in the database

##### Parameters
This endpoint's controller implementation is located at `src/apis/pricing-api/src/price/handlers.ts` and takes no paramaters

##### Response

###### Success
```json
{
    "id": 11996886,
    "address": "0xd6d83af58a19cd14ef3cf6fe848c9a4d21e5727c",
    "block_number": "10031560",
    "chain_id": "80084",
    "price": "0.143075595194",
    "timestamp": "2025-01-31T14:05:29.935Z",
    "created_at": "2025-01-31T14:05:29.935Z"
}
```
