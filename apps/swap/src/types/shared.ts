export type Token = Partial<{ // FIXME: remove partial
  chainId: number;
  address: string;
  symbol: string;
  id: string;
  name: string;
  isNative: boolean;
  decimals: number;
  tokenURI: string;
  tags: string[];
  isToken: boolean;
}>
