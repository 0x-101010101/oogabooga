import { getAddress } from 'viem'

export async function getGudBeraList() {
  const file = Bun.file('./Gud Bera Submission.csv')
  const lines = await file.text().then((x) => x.split('\n'))

  const addresses = lines
    .slice(1)
    .filter((x) => !!x)
    .map((line) => {
      const addrStr = line.split(',')[4].slice(1, -1).trim()
      return getAddress(addrStr)
    })
  return addresses
}

export async function getSuperBeraList() {
  const file = Bun.file('./Super Bera Submission.csv')
  const lines = await file.text().then((x) => x.split('\n'))

  const addresses = lines
    .slice(1)
    .filter((x) => !!x)
    .map((line) => {
      const addrStr = line.split(',')[4].slice(1, -1).trim()
      return getAddress(addrStr)
    })
  return addresses
}
