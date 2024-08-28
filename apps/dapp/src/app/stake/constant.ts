import { TabItem } from "@/components/swap-settings/tabs/settings-tabs";

export const STAKE_FORM_TABS: TabItem[] = [
  { name: "Stake", value: "stake" },
  { name: "Unstake", value: "unstake" },
  { name: "Cooldowns", value: "cooldowns" },
];

export const REDEEM_FORM_STEPS = [
  { name: "Deallocate from rewards module", value: "unallocate" },
  { name: "Unstake sOOGA", value: "unstake" },
];

export const REDEEM_MOBILE_FORM_STEPS = [
  { name: "Deallocate", value: "unallocate" },
  { name: "Unstake sOOGA", value: "unstake" },
];

export const STAKE_FORM_STEPS = [
  { name: "Stake for sOOGA", value: "stake" },
  { name: "Allocate for rewards", value: "allocate" },
];

export const STAKING_PROCESS_STEPS = ["Approve OOGA", "Stake"];
export const UNSTAKING_PROCESS_STEPS = ["Approve OOGA", "Stake"];

export const ALLOCATE_PROCESS_STEPS = [
  "Approve sOOGA",
  "Approve allocation",
  "Allocate",
];
export const DEALLOCATE_PROCESS_STEPS = ["Deallocate"];
