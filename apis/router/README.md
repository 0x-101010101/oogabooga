# Ooga Booga Historical Pricing API

## Overview
The OB historical pricing api is designed around the OB historical pricing service, serving as a API wrapper to allow reading asset price data from our internal database. The api supports different endpoints for querying price data. This
api stores prices data for Berachain assets for most blocks but it is definitely not super granular and should opnly be used as a rough estimation of an assets price for that given block. If you neeed super granular price data we suggest that you use a service like Pyth, who provide very accurate and up to date price information for many assets.

## Table of Contents
- [Overview](#overview)
- [Description](#description)
- [Endpoints](#endpoints)
  - [Fetch Latest Price](#fetch-latest-price)
  - [Fetch Price By Block](#fetch-price-by-block)
  - [Fetch Price By Range](#fetch-price-by-range)
  - [Fetch Supported Assets](#fetch-supported-assets)
- [Usage](#usage)

## Description
This service is a REST API bootstrapped with Elysia.js with TypeScript for End-to-End Type Safety, type integrity, and robust developer experience. Our api provides three endpoints for querying our asset price collection. Those are `/latest`, `/block`, and `range`.

## Endpoints
The available endpoints that can be called from the is service are desibed below along with there available query params and respective responses.

### Fetch Latest Price

```GET- /price/v2/latest```

### Description
this endpoint returns the price for a given asset at the most recent block that we have stored in our internal database

#### Parameters
This endpoint's controller implementation is located at `src/handlers/price/index.ts`

| Parameter      | Description                                                                                                   |
|----------------|---------------------------------------------------------------------------------------------------------------|
| assetAddress        | This parameter specifies the address of the asset to query                                              |

#### Response

##### Success
```json
{
    "id": 2434,
    "address": "0x2577d24a26f8fa19c1058a8b0106e2c7303454a4",
    "block_number": "9907918",
    "price": "11755.535980218021",
    "timestamp": "2025-01-29T13:42:44.157Z",
    "created_at": "2025-01-29T13:42:44.157Z"
}
```

##### Error
```json
{
  "error": "some string with with error message"
}
```

### Fetch Price By Block

```GET- /price/v2/block```

### Description
For redirecting the user to a providers buy flow we need to generate a widget url that we use in an IFRAME on our frontend. For security reasons we need to generate a signature on our backend so that the users wallet address is tied to
there purcahse query. If when the user naivigates to the provider to complete the purchase and the wallet address is different thn the purchase will fail. this endpoint generate this signature and attaxhes it to the end of the iframe url

#### Parameters
This endpoint's controller implementation is located at `src/handlers/price/index.ts`

| Parameter      | Description                                                                                                   |
|----------------|---------------------------------------------------------------------------------------------------------------|
| assetAddress   | This parameter specifies the address of the asset to query                                                    |
| blockNumber    | This parameter specifies the block that you want to query                                                     |

#### Response


##### Success
```json
{
    "id": 2434,
    "address": "0x2577d24a26f8fa19c1058a8b0106e2c7303454a4",
    "block_number": "9907918",
    "price": "11755.535980218021",
    "timestamp": "2025-01-29T13:42:44.157Z",
    "created_at": "2025-01-29T13:42:44.157Z"
}
```

##### Error
```json
{
  "error": "some string with with error message"
}
```

### Fetch Price By Range

```GET- /price/v2/block```

### Description
For redirecting the user to a providers buy flow we need to generate a widget url that we use in an IFRAME on our frontend. For security reasons we need to generate a signature on our backend so that the users wallet address is tied to
there purcahse query. If when the user naivigates to the provider to complete the purchase and the wallet address is different thn the purchase will fail. this endpoint generate this signature and attaxhes it to the end of the iframe url

#### Parameters
This endpoint's controller implementation is located at `src/handlers/price/index.ts`

| Parameter      | Description                                                                                                   |
|----------------|---------------------------------------------------------------------------------------------------------------|
| assetAddress   | This parameter specifies the address of the asset to query                                                    |
| blockNumber    | This parameter specifies the block that you want to query                                                     |
| startBlock     | This parameter specifies the start block for your range                                                       |
| endBlock       | This parameter specifies the end block for your range                                                         |

#### Response


##### Success
```json
[
    {
        "id": 1,
        "address": "0x2577d24a26f8fa19c1058a8b0106e2c7303454a4",
        "block_number": "9906696",
        "price": "11752.992318534829",
        "timestamp": "2025-01-29T12:56:12.726Z",
        "created_at": "2025-01-29T12:56:12.726Z"
    },
    {
        "id": 304,
        "address": "0x2577d24a26f8fa19c1058a8b0106e2c7303454a4",
        "block_number": "9906698",
        "price": "11752.987606871617",
        "timestamp": "2025-01-29T12:56:18.767Z",
        "created_at": "2025-01-29T12:56:18.767Z"
    },
    {
        "id": 607,
        "address": "0x2577d24a26f8fa19c1058a8b0106e2c7303454a4",
        "block_number": "9906699",
        "price": "11752.994020478329",
        "timestamp": "2025-01-29T12:56:21.788Z",
        "created_at": "2025-01-29T12:56:21.788Z"
    }
]
```

##### Error
```json
{
  "error": "some string with with error message"
}
```

### Fetch Supported Assets

```GET- /fetch-provider-availabilitiess```

### Description
This enpoint will return all of the assets in the db that price data is available for

#### Parameters
This endpoint's controller implementation is located at `src/handlers/price/index.ts` and takes no parameters                                            |

#### Response

##### Success
```json
{
  [
    "0x2577d24a26f8fa19c1058a8b0106e2c7303454a4",
    "0x7507c1dc16935b82698e4c63f2746a2fcf994df8",
    "0x0e4aaf1351de4c0264c5c7056ef3777b41bd8e03",
    "0x806ef538b228844c73e8e692adcfa8eb2fcf729c",
    "0xf5afcf50006944d17226978e594d4d25f4f92b40",
    "0x1e94a8cee3e5bd97e0cd933b8f8537fc3db4fce7",
    "0x7629668774f918c00eb4b03adf5c4e2e53d45f0b",
    "0x343499e6315f7d3473a12aaf660ac02b5739c382",
  ]
}
```

##### Error
```json
{
  "error": "some string with with error message"
}
```

## Usage
to this this service there is a script that you can run from the root package.json of this monorepo. Note that this service also depends on the Extractor API. This needs to be started first in order run this suervice. To run run the following commands seperatly. The extractor api is the service that updates the prices from calculating them from the different pool supported by Ooga Booga. 
```
bun run extractor:dev // start extractor
bun run historical-pricing:dev // start pricing api
```
