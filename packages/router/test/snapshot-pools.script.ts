const EXTRACTOR_SERVER =
  'https://extractor-mainnet-dev-development-testnet.up.railway.app'

async function main() {
  const url = `${EXTRACTOR_SERVER}/pool-codes-bin`
  const resp = await fetch(url)
  const data = new Uint8Array(await resp.arrayBuffer())

  await Bun.write('pools-80094.bin', data)
  console.log('written to bin')
}

main()
