import crypto from 'node:crypto'
import OAuth from 'oauth-1.0a'
import { OAUTH_CONSUMER_KEY, OAUTH_CONSUMER_SECRET } from './config'

export const oauth = new OAuth({
  consumer: { key: OAUTH_CONSUMER_KEY, secret: OAUTH_CONSUMER_SECRET },
  signature_method: 'HMAC-SHA1',
  hash_function(base_string, key) {
    return crypto.createHmac('sha1', key).update(base_string).digest('base64')
  },
})
