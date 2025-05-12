import { OBTwapOnboard } from '@oogabooga/twap'
import {
  BRAHMA_API_KEY,
  BRAHMA_BASE_URL,
  BRAHMA_REGISTRY_ID,
  CHAIN_ID,
} from './config'

export const twapService = new OBTwapOnboard(
  BRAHMA_API_KEY,
  BRAHMA_REGISTRY_ID,
  `${BRAHMA_BASE_URL}/v1/vendor/`,
  Number(CHAIN_ID),
)
