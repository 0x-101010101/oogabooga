import { Extractor } from '@oogabooga/extractor'
import { CHAIN_ID, EXTRACTOR_CONFIG } from './config'

const extractor = new Extractor(EXTRACTOR_CONFIG[CHAIN_ID])

export default extractor
