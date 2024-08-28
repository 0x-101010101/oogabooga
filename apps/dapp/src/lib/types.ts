import { Address, Hex } from "viem";

export enum TokenAmountControlTypes {
  Pay = "pay",
  Receive = "receive",
}

export interface Token {
  chainId: number;
  decimals: number;
  symbol: string;
  name: string;
  id: string;
  isNative: boolean;
  isToken: boolean;
  tokenURI: string;
  address: Address;
}
export interface Route {
  poolAddress: string;
  poolType: string;
  poolName: string;
  poolFee: number;
  tokenFrom: number;
  tokenTo: number;
  share: number;
  assumedAmountIn: bigint;
  assumedAmountOut: bigint;
  liquidityProvider: string;
}

export type PriceData = {
  balance: string | undefined;
  usdBalance: number | undefined;
};

export type TransactionStatus = "success" | "error" | "pending";

export type ErrorType = "apiError" | "warning";

export type SocialMedia = "twitter" | "discord";

export type Signature = {
  //// r,s,v the components of the EIP-712 signature that proves the owner’s consent
  r: Hex;
  s: Hex;
  v: number;
};

export type PermitSignature = Signature & {
  value: bigint;
  deadline: bigint;
};

export type PermitSignatureReqFormat = Signature;

export type Domain = {
  name: string;
  chainId: number;
  verifyingContract: Hex;
  version: string;
};

export type PermitMessage = {
  owner: Hex;
  spender: Hex;
  value: bigint;
  nonce: bigint;
  deadline: bigint;
};

export type DomainReqFormat = {
  name: string;
  chainId: number;
  verifyingContract: string;
  version: string;
};

export type PermitMessageReqFormat = {
  owner: string;
  spender: string;
  value: string;
  nonce: string;
  deadline: string;
};

export type PermitData = {
  signatureHash: Hex;
  permit: PermitSignature;
  domain: Domain;
  message: PermitMessage;
};

export type PermitReqFormat = {
  permit: PermitSignatureReqFormat;
  domain: DomainReqFormat;
  message: PermitMessageReqFormat;
};

export type SignPermitProps = {
  contractAddress: Hex;
  erc20Name: string;
  ownerAddress: Hex;
  spenderAddress: Hex;
  deadline: bigint;
  chainId: number;
  permitVersion?: string;
  nonce: bigint;
};

export type Eip2612Props = SignPermitProps & {
  value: bigint;
};

export type FootLink = {
  text: string;
  subText: string;
  link: string;
};

export type NotificationType = "warning" | "error" | "success";

export type NotificationBannerType = {
  type: NotificationType;
  header?: string;
  message: string;
  visible: boolean;
};

export type Competitor = {
  source: string;
  amountOut: bigint;
};

export type SwapReceipt = {
  fromToken?: Token;
  fromTokenAmount?: bigint;
  toToken?: Token;
  toTokenAmount?: bigint;
  hash?: string;
  screenshot?: string | undefined;
  competitors?: Competitor[];
};

export type PriceDiff = { source: string; usdPriceDiff: number };
