import { usePrice } from '@sushiswap/react-query'
import { ChainId } from 'sushi'

export default function useBeraPrice() {
  const addressIn = '0x5806E416dA447b267cEA759358cF22Cc41FAE80F'
  const { data } = usePrice({
    chainId: ChainId.BERACHAIN_ARTIO,
    address: addressIn,
  })

  if (data !== undefined) return data.numerator / data.denominator
}
