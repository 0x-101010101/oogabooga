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
          // biome-ignore lint/suspicious/noConsole: <explanation>
          console.log(decoder.decode(value, { stream: true }))
        }
      }
    }
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Error:', error)
  }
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

// // Run the function
// fetchData()
