import { SwapperValue } from '@/types/swapper'

export const swapperValueInitial:SwapperValue = {
  fromToken: {
 "chainId": 80085,
        "decimals": 18,
        "symbol": "BERA",
        "name": "BERA Token",
        "id": "80085:NATIVE",
        "isNative": true,
        "isToken": false,
    "tokenURI": "https://artio-static-asset-public.s3.ap-southeast-1.amazonaws.com/assets/bera.png"
  },
  toToken: {
    "chainId": 80085,
        "decimals": 18,
        "symbol": "Honey",
        "name": "Honey",
        "id": "80085:0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B",
        "isNative": false,
        "isToken": true,
        "address": "0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B",
        "tokenURI": "https://artio-static-asset-public.s3.ap-southeast-1.amazonaws.com/assets/honey.png"
  },
}
