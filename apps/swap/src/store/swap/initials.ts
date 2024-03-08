import { InputValue, SwapperValue } from '@/types/swapper'

const tokenFromInitial: InputValue = {
  token: {
    chainId: 2061,
    address: '0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B',
    symbol: 'HONEY',
    name: 'Honey',
    decimals: 18,
    logoURI: 'https://artio-static-asset-public.s3.ap-southeast-1.amazonaws.com/assets/honey.png',
    tags: ['stablecoin', 'featured']
  },
  amount: 500,
  amountInDollars: 500.04
}

const tokenToInitial: InputValue = {
  token: {
    chainId: 2061,
    address: '0x5806E416dA447b267cEA759358cF22Cc41FAE80F',
    symbol: 'WBERA',
    name: 'Wrapped Berachain Token',
    decimals: 18,
    logoURI: 'https://artio-static-asset-public.s3.ap-southeast-1.amazonaws.com/assets/wbera.png',
    tags: ['featured']
  },
  amount: 500,
  amountInDollars: 500.04
}

export const swapperValueInitial:SwapperValue = {
  from: tokenFromInitial,
  to: tokenToInitial
}
