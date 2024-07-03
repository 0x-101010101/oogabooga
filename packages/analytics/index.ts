import { logger } from '@oogabooga/utils'
import * as _ from 'radash'

const API = 'https://sunny-learning-production-testnet.up.railway.app'

const hashApiKey = (apiKey: string) => {
  const hasher = new Bun.CryptoHasher('sha512-256')
  hasher.update(apiKey)
  return hasher.digest('base64')
}

const apiNames = async () => {
  const textFile = await Bun.file('api-keys.csv').text()
  const apiKeys = textFile.split('\n').map((x) => {
    const [_, key, name] = x.split(',')
    const apiKey = key.replace('"', '')

    return { apiKey, hashed: hashApiKey(apiKey), name }
  })
  return new Map(apiKeys.map((x) => [x.hashed, x]))
}

async function queryTraces() {
  const url = new URL(`${API}/api/traces`)
  url.searchParams.set('service', 'public-api')
  url.searchParams.set('limit', '5000')
  url.searchParams.set('start', '1716980400000000')

  const res = await fetch(url)
  const traces = await res.json()
  logger.info('Total calls', traces.data.length)
  const spans = traces.data.map((data: any) => data.spans[0])
  const startTimes: number[] = spans.map((span: any) => span.startTime)

  const apiKeyMap = await apiNames()

  const relevantStats: {
    timestamp: number
    apiKeyHash: string
    name: string
  }[] = spans.map((span: any) => {
    const apiKeyHash = span.tags[0].value
    return {
      timestamp: span.startTime,
      apiKeyHash,
      name: apiKeyMap.get(apiKeyHash)?.name,
    }
  })

  const earliestTime = new Date(Math.min(...startTimes) / 1000)
  const latestTime = new Date(Math.max(...startTimes) / 1000)

  logger.info('Start', earliestTime, 'End', latestTime)
  logger.info(
    'Result',
    _.counting(relevantStats, (value) => value.name),
  )
}

queryTraces()
  .then(() => {
    logger.info('Analytics fetched')
    process.exit(0)
  })
  .catch((err) => {
    logger.error(err)
  })
