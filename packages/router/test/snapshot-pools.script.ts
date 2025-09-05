const EXTRACTOR_SERVER =
  // 'https://extractor-mainnet-dev-development-testnet.up.railway.app'
  // 'http://localhost:80'
  'https://extractor-hyperevm-dev.up.railway.app'

async function main() {
  const url = `${EXTRACTOR_SERVER}/pool-codes-bin`
  const resp = await fetch(url)
  const data = new Uint8Array(await resp.arrayBuffer())

  await Bun.write('pools-999.bin', data)
  console.log('written to bin')
}

main()
