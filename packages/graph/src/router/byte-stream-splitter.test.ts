import { bytesToHex, hexToBytes } from 'viem'
import { describe, expect, it } from 'vitest'
import { SplitByteStream } from './ByteStreamSplitter'

describe('SplitByteStream', () => {
  const shortHexString =
    '0x0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20'
  const shortHexStringWithoutPrefix =
    '0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20'

  const longHexString =
    '0x504e41550100000003b801000000040d00a68ae09e2e1e2434d88b63f54c67662942a295f7230fffe2c49debee95087edd65bd6daa8968b5d88de3b1a8bf08b44608c62824aa4fd956b42da07a7f2fc9b700032d5539f3b345bae5e504f485a39634f1ca8a03909c62316a1a0dd7ab10294c8613c207770fba8b145da46611c8253f4f39b9635103b49ff472a650b2e811fabc0104ab02e026d9f4dc28b120fcc5eede39cdac9511c5a14773c7568c5f4b539f30613d354fb126413242d8fea5ebee4d004c8cb8f4140477c7d4e59c902a6c32adbd0106b1afd528a681cbc9f650c6ea66814e7fdf194eb54391dd251d5e0b58d91e8b7c1c44852559a259b52e605fb86cc34d20521d4bb987dac325aa979877a2464d30010804da521ad01954fca8b042057cc95743130fc4108076722cd49bc3264150f8861da0972df1f2dbe9d82d7edb13d54038cdcb2e20852ecc2918eddc1b92c9733e000a578e95f1a385b1f716d6481b126966274deb5b5101104c1366037a99839658bd573d083a814f7edc7e34778ed486081c10508c7bd53c0620f6d9d3f56df4e204010b2c5218766bd93ee40bce49c1526e9f9f65959d907dbd84888ab1cfed4ee93f2a4ff54a4fb84858ce01cc771ee0e135d6b4fa7bcdb7bcda4a6963ecfdf0582a54010c5fccf11dfc11ca59581af08a7db97fbbdc2e3f515a92f7ae21cb787b7508eb5f045e50f48ed006c45a654b23d324f53b940cf038fcfff3acf729b965b99f3cbf000dc217a96c19671a982a91986e3ba7e3de7f0bd51e58cb240247f9b0942db6d36a729416aa65ed73030797da2da15261dc52639c399b5fc3f0d1c6d793452f016d010ee3cb377b1e00c9f0515cfe019595c3a3a4b7fbd8590171215c7244c4d9b1a5493d9ee4dd3ef3e7d66601b36c1fdaadd47b6ffbd0d8c1be114417521a9f2599a7010fed24c1c956f96498ce31f53bcb0fc75c070df44342e7fdbd2e33d80d493cf04128902dd6a02a26e6206d146ea4a71cf49d589bb80fc20b45973174abab915b330110459375fea9a638261fc2bf4857f012247def5a79711461afe44766f6dc9ee8903c21983734e1d1e95a35f777ab062400b101a006ce3f496b2ad894592f9e991e00115777d089e1309d539ed8869f0d2fb2f43b47f958424c3db3a0ee27ae50d164363370e71254f264bab1f98e15a94450f4c67424e6eee496eb218c87a2300f668900682097f600000000001ae101faedac5851e32b9b23b5f9411a8c2bac4aae3ed4dd7b811dd1a72ea4aa710000000007d5c0f4014155575600000000000ce33f3f00002710153b33c869b9eeeefcf76fa2608ec9e3b16d5b4703005500962088abcfdbdb6e30db2e340c8cf887d9efb311b1f2f17b155a63dbb6d40265000000001a1adf7e00000000000558e3fffffff800000000682097f600000000682097f60000000019c0252e000000000006c4550c4ec83afd737a9752a8d0a7f747329e40fe0df34dd6fddebad2e6edc5c41253e67fcdf4b680d2cb3121aee2de96ec7a7eac367d9d86aa479d85ee0a4a245e06afc6c1703fd3fd0b714e507527a3ec5320a272f2df3bfca0081e334f0e185cfa0320a1921882f1026b32e3737a753161747a529e92d5d5c78512d2e1325f688a32a7177f2ebbbd9ec30664d6e24d735df4d0471da9033e3123a3272f517703a63179542e496c40f59b50d2ff718640fea1ccde64d4ddcb59d78fcb6fbda241688351018d0a7aeab0f63cf0cdc8a62a969a2f94e9db3aeacb5e6b6c1e61ef07b6ef8d95a7817c578b58b249ab311037029b0055007d80a0d7344c6632c5ed2b85016f32aed4f831294e274739d92bb9e32df5b22f0000000021445dae00000000002f9f79fffffff800000000682097f600000000682097f60000000020b6844a00000000002777150c738f7d6254f322fdc150c2440dea804f2b6164ba848d9a8714ce704f8b628b0dc75e4b2ed5417c6c018916e9c5790d5daf58b5665df17625907efc79fbc5317788b50c13574b5589018964468ef1de17a712a7b5c9d841b20b49977b0cff3e4da9b805598eef580fc2b65ef45f674cb69ccf73ebeab67954066f2124b2fb212a44ff6baff7acec0710b147333de071ecb2d8f1f627be395550b27ef46fd719b5930a29ba80ec370611eeddbdabe3458c5d915e5fddcb59d78fcb6fbda241688351018d0a7aeab0f63cf0cdc8a62a969a2f94e9db3aeacb5e6b6c1e61ef07b6ef8d95a7817c578b58b249ab311037029b005500c929105a1af143cbfc887c4573947f54422a9ca88a9e622d151b8abdf5c2962f00000000242c2956000000000020cca8fffffff800000000682097f600000000682097f6000000002372b9ec00000000001cabbc0c2edbd3cb424d4b962732120e45243b41f67ad58e16ece6729de893c2e0c85401a9a5f1de954c564227dd2f6aef7b0dd75803e9c86882a6675b7475515f297ca1d8ed0f14cd82fe0305ebe0ab431c59d84896e1c2ff82f3ae661729ab1ca6de5ce43817ae28d29972b26be4476206a4f6b891247ba6ceca51f39d3ea1df9afd70b3cd8277b9594fcb24218389dfbe48f3a2ddd50e0f7f085fee059b82fc83e7770804dff826cf687444152cad3cafadbab195bdf7d9f736a14667a46b71187c2158d4101edb4784085f9d770c75e9e6dcf6b0eed1413993c5c42f2307ef07b6ef8d95a7817c578b58b249ab311037029b'
  const longHexStringWithoutPrefix = longHexString.slice(2)

  const compareChunks = (actual: Uint8Array[], expected: Uint8Array[]) => {
    expect(actual.length).toBe(expected.length)
    actual.forEach((chunk, i) => {
      expect(bytesToHex(chunk)).toBe(bytesToHex(expected[i]))
    })
  }

  it('handles long hex string with "0x" prefix', () => {
    const input = longHexString
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)
    expect(originalLength).toBe(1947)
    expect(chunks.length).toBe(61)
    const reconstructed = SplitByteStream.joinBytes(chunks, originalLength)
    expect(reconstructed).toBe(input)
  })

  it('handles long hex string without "0x" prefix', () => {
    const input = longHexStringWithoutPrefix
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)
    expect(originalLength).toBe(1947)
    expect(chunks.length).toBe(61)
    const reconstructed = SplitByteStream.joinBytes(chunks, originalLength)
    expect(reconstructed).toBe(longHexString)
  })

  it('handles short hex string (6 bytes)', () => {
    const input = '0x010203040506'
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)
    expect(originalLength).toBe(6)
    expect(chunks.length).toBe(1)
    const expectedChunk = new Uint8Array(32)
    expectedChunk.set(hexToBytes(input), 0)
    compareChunks(chunks, [expectedChunk])
    const reconstructed = SplitByteStream.joinBytes(chunks, originalLength)
    expect(reconstructed).toBe(input)
  })

  it('handles hex string exactly 32 bytes', () => {
    const input = shortHexString
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)
    expect(originalLength).toBe(32)
    expect(chunks.length).toBe(1)
    const expectedChunk = hexToBytes(shortHexString)
    compareChunks(chunks, [expectedChunk])
    const reconstructed = SplitByteStream.joinBytes(chunks, originalLength)
    expect(reconstructed).toBe(shortHexString)
  })

  it('handles hex string not multiple of 32 (33 bytes)', () => {
    const input = `${shortHexString}01`
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)
    expect(originalLength).toBe(33)
    expect(chunks.length).toBe(2)
    const expectedFirstChunk = hexToBytes(shortHexString)
    const expectedSecondChunk = new Uint8Array(32)
    expectedSecondChunk[0] = 0x01
    compareChunks(chunks, [expectedFirstChunk, expectedSecondChunk])
    const reconstructed = SplitByteStream.joinBytes(chunks, originalLength)
    expect(reconstructed).toBe(input)
  })

  it('handles hex string multiple of 32 (64 bytes)', () => {
    const input = `0x${shortHexStringWithoutPrefix}${shortHexStringWithoutPrefix}`
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)
    expect(originalLength).toBe(64)
    expect(chunks.length).toBe(2)
    const expectedChunk = hexToBytes(shortHexString)
    compareChunks(chunks, [expectedChunk, expectedChunk])
    const reconstructed = SplitByteStream.joinBytes(chunks, originalLength)
    expect(reconstructed).toBe(input)
  })

  it('handles empty hex string', () => {
    const input = '0x'
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)
    expect(originalLength).toBe(0)
    expect(chunks.length).toBe(0)
    const reconstructed = SplitByteStream.joinBytes(chunks, originalLength)
    expect(reconstructed).toBe('0x')
  })

  it('handles short non-divisible hex string (7 bytes)', () => {
    const input = '0x01020304050607'
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)
    expect(originalLength).toBe(7)
    expect(chunks.length).toBe(1)
    const expectedChunk = new Uint8Array(32)
    expectedChunk.set(hexToBytes(input), 0)
    compareChunks(chunks, [expectedChunk])
    const reconstructed = SplitByteStream.joinBytes(chunks, originalLength)
    expect(reconstructed).toBe(input)
  })

  it('handles large hex string (100 bytes)', () => {
    const input = `0x${'01'.repeat(100)}`
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)
    expect(originalLength).toBe(100)
    expect(chunks.length).toBe(4)
    const expectedChunk = new Uint8Array(32).fill(0x01)
    const lastChunk = new Uint8Array(32)
    lastChunk.fill(0x01, 0, 4)
    compareChunks(chunks, [
      expectedChunk,
      expectedChunk,
      expectedChunk,
      lastChunk,
    ])
    const reconstructed = SplitByteStream.joinBytes(chunks, originalLength)
    expect(reconstructed).toBe(input)
  })

  it('handles hex string with multiple chunks (96 bytes)', () => {
    const input = `0x${shortHexStringWithoutPrefix.repeat(3)}`
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)
    expect(originalLength).toBe(96)
    expect(chunks.length).toBe(3)
    const expectedChunk = hexToBytes(shortHexString)
    compareChunks(chunks, [expectedChunk, expectedChunk, expectedChunk])
    const reconstructed = SplitByteStream.joinBytes(chunks, originalLength)
    expect(reconstructed).toBe(input)
  })
})
