import { check, sleep } from 'k6'
import http from 'k6/http'
import { Rate } from 'k6/metrics'
import { Trend } from 'k6/metrics'

// Create custom metrics
const rateLimitErrors = new Rate('rate_limit_errors')
const responseTimeTrend = new Trend('response_time')

const scenarios = {
  // Test Cloudflare rate limiting
  high_rate_test: {
    executor: 'constant-arrival-rate',
    rate: 80, // Double the rate limit (40 r/s)
    timeUnit: '1s',
    duration: '1m',
    preAllocatedVUs: 50,
    maxVUs: 100,
    exec: 'rateLimitTest',
    tags: { test_type: 'high_rate' },
  },
  // Test just above rate limit
  edge_rate_test: {
    executor: 'constant-arrival-rate',
    rate: 46, // Slightly above rate limit
    timeUnit: '1s',
    duration: '1m',
    preAllocatedVUs: 50,
    maxVUs: 100,
    exec: 'rateLimitTest',
    tags: { test_type: 'edge_rate' },
  },
  // Test below rate limit
  safe_rate_test: {
    executor: 'constant-arrival-rate',
    rate: 35, // Below rate limit
    timeUnit: '1s',
    duration: '1m',
    preAllocatedVUs: 50,
    maxVUs: 100,
    exec: 'rateLimitTest',
    tags: { test_type: 'safe_rate' },
  },
  // Scenario 2: Load test for unprotected domain
  load_test: {
    executor: 'ramping-vus',
    startVUs: 10,
    stages: [
      { duration: '90s', target: 800 },
      { duration: '90s', target: 2000 },
      { duration: '90s', target: 4500 },
      { duration: '90s', target: 8000 },
      { duration: '90s', target: 3000 },
    ],
    exec: 'loadTest',
    tags: { test_type: 'load' },
  },
}

const { SCENARIO } = __ENV

export const options = {
  scenarios: SCENARIO
    ? {
        ...(SCENARIO === 'all'
          ? scenarios
          : { [SCENARIO]: scenarios[SCENARIO] }),
      }
    : {},
  thresholds: {
    http_req_duration: ['p(95) < 3000'], // 95% of requests should complete within 3s
    rate_limit_errors: ['rate<0.1'], // Error rate should be less than 10%
    response_time: [
      'p(50) < 1000', // 50th percentile < 1s
      'p(75) < 1500', // 75th percentile < 1.5s
      'p(90) < 2000', // 90th percentile < 2s
      'p(99) < 3000', // 99th percentile < 3s
    ],
  },
  summaryTrendStats: [
    'avg',
    'min',
    'med',
    'max',
    'p(50)',
    'p(75)',
    'p(90)',
    'p(99)',
  ],
  http: {
    discardResponseBodies: true,
    noConnectionReuse: true,
  },
}

// Scenario 1: Rate limit test against Cloudflare-protected domain
export function rateLimitTest() {
  const res = http.get(
    'https://mainnet.internal.oogabooga.io/route/swap/v1/?tokenIn=0x2F6F07CDcf3588944Bf4C42aC74ff24bF56e7590&tokenOut=0x6969696969696969696969696969696969696969&amount=1000000000000000&to=0xec17E7D8DE2830E41f2e5bB37991e39814574102&maxSlippage=0.005&liquidityProviders=KodiakV2&liquidityProviders=KodiakV3',
    {
      tags: { test_type: 'rate_limit' },
      headers: {
        'User-Agent': 'k6-test',
      },
    },
  )

  // Add response time to trend metric
  responseTimeTrend.add(res.timings.duration)

  check(res, {
    'not rate limited': (r) => r.status !== 429,
  })

  check(res, {
    'is through cloudflare': (r) => r.headers['Cf-Ray'] !== undefined,
  })

  rateLimitErrors.add(res.status === 429)

  sleep(Math.random() * 0.1) // Reduced sleep for more consistent rate
}

// Scenario 2: Load test against unprotected domain
export function loadTest() {
  const res = http.get(
    'https://internal-gateway-copy-production-testnet.up.railway.app/route/swap/v1/?tokenIn=0x2F6F07CDcf3588944Bf4C42aC74ff24bF56e7590&tokenOut=0x6969696969696969696969696969696969696969&amount=1000000000000000&to=0xec17E7D8DE2830E41f2e5bB37991e39814574102&maxSlippage=0.005&liquidityProviders=KodiakV2&liquidityProviders=KodiakV3',
    {
      tags: { test_type: 'load' },
    },
  )

  // Add response time to trend metric
  responseTimeTrend.add(res.timings.duration)

  check(res, {
    'is not through cloudflare': (r) => r.headers['Cf-Ray'] === undefined,
  })

  check(res, {
    'status was 200': (r) => r.status === 200,
    'response time OK': (r) => r.timings.duration < 3000,
  })

  // Add some think time between requests
  sleep(1)
}
