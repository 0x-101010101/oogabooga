import { signerAccount } from '~/config'
import { getSignature } from '~/service'

const signature = await getSignature(
  signerAccount,
  '12345678',
  '0x215601836205D565778faa31e6AfDfcc47e4798b',
)

console.dir(signature)
