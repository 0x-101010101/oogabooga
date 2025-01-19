// const main = async () => {
//   const priceRespose = await fetch(
//     `https://hermes.pyth.network/v2/updates/price/latest?ids%5B%5D=0xef1ebca436c227f537b3cb510a052604b7f616b9f8a54ec206d98b5afcaab1f3`,
//     // 'https://hermes.pyth.network/v2/updates/price/stream?ids[]=0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
//   ) //0xef1ebca436c227f537b3cb510a052604b7f616b9f8a54ec206d98b5afcaab1f3
//   const priceRes = await priceRespose.json()
//   return priceRes
// }
// main()
//   .then((r) => console.log(r.parsed))
//   .catch((e) => console.log(e))

// import fetch from 'node-fetch';

// Define the URL and query parameters
const url = 'https://hermes.pyth.network/v2/updates/price/stream'
const params = new URLSearchParams()
params.append(
  'ids[]',
  '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
)

// Create the full URL with query parameters
const fullUrl = `${url}?${params.toString()}`

// Fetch data using the `fetch` API
async function fetchData() {
  try {
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        // Add any additional headers if needed
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`)
    }

    // Process the response as a stream (since the curl used `-N` which means keep the connection open)
    const reader = response.body?.getReader()
    if (reader) {
      const decoder = new TextDecoder()
      let done = false
      while (!done) {
        const { value, done: doneReading } = await reader.read()
        done = doneReading
        if (value) {
          const decoded = decoder.decode(value, { stream: true })
          const strippedValue = decoded.slice(5, decoded.length - 1)
          try {
            console.log(JSON.parse(strippedValue))
          } catch (err) {}
        }
      }
    }
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Error:', error)
  }
  //   const x = `{"binary":{"encoding":"hex","data":["504e41550100000003b801000000040d00059c79eb9efe35db7852ce48fccf39fdcecbb19ef36631452b32652ad36708cc534f2f6dc5c878a6fd1bc46cc97f8de915b2af747d3cb0f72e58f86e2af7b5c101037d25c06bdfcb4904805a75c32ffdceb7f0fce424457e99fd3019d5430d97bcfc567984056282c9c0264ab4783a6e62cb5281c89b93c0e704f9b08731bdd702650104ed529ee15320c89da216e6d318fa0056bed8f9130c35d4698e303a11615efd6e5a5d53522be6bb0902f301ba88b3acc38b58e3e627c2fcf89b15e6ad171e47390006261842fc324abb27e90565e687b908616462a139ce667bebde7ceef86c57441b2fa7e0d830e351efa6fadf9eb368b4a895f223bb8f73f81254f3c5e0dfb1cb0e0108e7e877324446f4624477a40003eb333543bd2153707182ae8b8d666b9f0c70ac018d732d33b4d85aeee4ad3f455ba192f516b4fd8eac885aaa07a11ab8f6f93c000a438fca6f247daa03a121d27cdff6b570e395d8682db6a6811baad3f3234da60f0efc666ad9f805469e34ca6cfdf1a1c12ae06fa981b43252100dc3528bda1004000b2fe59ffdcf14fbb69d6e542f31bf579d1a4ea16ec7654356336d80e5b17ccd6c22f8e7e1891a470db39afe5f1ef86ceac41dc89b3e9b2c6b9d135f6cc3f61a67000c112d19304f77dd9ce00e4f59a6c1839b21f65ec6b1feee23795d24feddd1c01620694bafc19a8e5f1d5bf5dea9787bd1abf80780cc0b68bf841d69a4304dd0f9000d3fd5c9c1b7765a2a462242cbebee15fde0c82dd540d4f43ee1d64e2ce78bb2695416f4fdf8ec2f21c9facce5e9f98773f7a078dae834f623492e856efcd3e1a0010ec057f576d2bdf928a6500d0242cf4b1047846a82e20ce938e697ec8ccfe18fe45253c319cfe3e18cf07d171a820e835e848e6ce1c598ad3a5128d7798805d480010fd4e44a8410aabb9f5f4e4d89dd7ed9121bb370a03cd68f1e03fc4bef7e1f7df518cbb37e6930b305ccddbf35c0cd188cae672d78acc25278e701bc8e7b37318a0010bf3cdad0fec4a931a1c08aea2c3a3e5566980cdad31a21e8bea4612d2db58b5950aa52017b1b21ef482c9a95d7e6730423ca6df85983394479a404afe80724ca0011a799bc27bcc7e020ff616502240831d49f178f540285de1d5f2d628d218a343c421813b966fb3db4cf60c4f3e44f23ca5786f2e2f6755898c81fa7941dc2051200678d2a5800000000001ae101faedac5851e32b9b23b5f9411a8c2bac4aae3ed4dd7b811dd1a72ea4aa7100000000066aa8a8014155575600000000000b778f21000027100ecc0583ce9795b20eb21c941d1e66e7a7631a2601005500e62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43000009893055ae0300000001b29929b6fffffff800000000678d2a5800000000678d2a5800000988359bb88000000001e25b7d700b89d7f98100bfad98fb172a37183bbd9b21a51523d6e5dcd9dbebfcee3f67b3abeee5312ffd9adb3a2df6ec4abade2a7d21dfac9813c00cd0e2be631e8c515da14cac0d073c85344766798af9feb005ddb3327a268f7f07f402b5b73fbbdb15ddb12709b9587620f102049da0ac5278731d2a0d4b99d32f648449895cb7f1b9f45c671c5aceb0a1bf60b5cf12395ebbadc325c9fc2ab5342819d79f94dad7776784e19f7c75db8ba62ef5567ff49e2b594cca729b53ed449868ae7340524839559d781bcb6311dba2cafd04a63c05e46cb4526e55b4d69a169ee09887"]},"parsed":[{"id":"e62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43","price":{"price":"10484826091011","conf":"7291349430","expo":-8,"publish_time":1737304664},"ema_price":{"price":"10480619600000","conf":"8092614000","expo":-8,"publish_time":1737304664},"metadata":{"slot":192384801,"proof_available_time":1737304665,"prev_publish_time":1737304664}}]}`
  //   const y = JSON.parse(x)
  //   console.log(y)
}

// Run the function
fetchData()

// const url = 'https://hermes.pyth.network/v2/updates/price/stream'
// const params = new URLSearchParams()
// params.append(
//   'ids[]',
//   '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
// )

// const fullUrl = `${url}?${params.toString()}`

// async function fetchData() {
//   let buffer = '' // Buffer to store the incoming stream data

//   try {
//     const response = await fetch(fullUrl, {
//       method: 'GET',
//       headers: {
//         'Content-Type': 'application/json',
//         // Add any additional headers if needed
//       },
//     })

//     if (!response.ok) {
//       throw new Error(`HTTP error! Status: ${response.status}`)
//     }

//     // Create a reader to read the stream
//     const reader = response.body?.getReader()
//     if (reader) {
//       const decoder = new TextDecoder()
//       let done = false

//       // Set up a 12-second interval to process the buffered data
//       setInterval(() => {
//         if (buffer) {
//           // Process the buffered data (e.g., log it or do something else)
//           // biome-ignore lint/suspicious/noConsole: <explanation>
//           console.log('Processing data:', buffer)
//           buffer = '' // Reset the buffer after processing
//         }
//       }, 12000) // 12000 ms = 12 seconds

//       // Read the stream and collect data in the buffer
//       while (!done) {
//         const { value, done: doneReading } = await reader.read()
//         done = doneReading

//         if (value) {
//           // Append the incoming stream data to the buffer
//           buffer += decoder.decode(value, { stream: true })
//         }
//       }
//     }
//   } catch (error) {
//     // biome-ignore lint/suspicious/noConsole: <explanation>
//     console.error('Error:', error)
//   }
// }

// // Run the functi
