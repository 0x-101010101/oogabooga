export const types = {
  GaslessRequest: [
    { name: "from", type: "address" },
    { name: "deadline", type: "uint48" },
    { name: "recipient", type: "address" },
    { name: "nonce", type: "uint256" },
    { name: "tokenIn", type: "address" },
    { name: "amountIn", type: "uint256" },
    { name: "tokenOut", type: "address" },
    { name: "amountOutMin", type: "uint256" },
    { name: "route", type: "bytes" },
  ],
} as const;

export const PRIMARY_TYPE = "GaslessRequest";
