"use client";
import React from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { switchChain } from "@wagmi/core";
import { config } from "@/components/providers/providers";
import { DEFAULT_CHAIN_ID } from "@/lib/constants";
import { logger } from "@/lib/pino";

type ObConnectButtonProps = {
  showChainSelector?: boolean;
  showNativeBalance?: boolean;
  buttonClassName?: string;
  fullWidth?: boolean;
  label?: string;
  hideTextXs?: boolean;
};

const ObConnectButton = ({
  showChainSelector,
  showNativeBalance,
  buttonClassName,
  fullWidth,
  label,
  hideTextXs,
}: ObConnectButtonProps) => {
  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        authenticationStatus,
        mounted,
      }) => {
        const ready = mounted && authenticationStatus !== "loading";
        const connected =
          ready &&
          account &&
          chain &&
          (!authenticationStatus || authenticationStatus === "authenticated");

        const switchToDefaultChain = async () => {
          try {
            await switchChain(config, { chainId: DEFAULT_CHAIN_ID });
          } catch (error) {
            logger.error(error);
          }
        };

        return (
          <div
            {...(!ready
              ? {
                  "aria-hidden": true,
                  style: {
                    opacity: 0,
                    pointerEvents: "none",
                    userSelect: "none",
                    width: "100%",
                  },
                }
              : fullWidth
                ? {
                    style: {
                      width: "100%",
                    },
                  }
                : {})}
          >
            {(() => {
              if (!connected) {
                return (
                  <Button
                    size="sm"
                    className={
                      fullWidth
                        ? "w-full " + (buttonClassName ?? "")
                        : (buttonClassName ?? "")
                    }
                    onClick={openConnectModal}
                  >
                    <Image
                      width={20}
                      height={20}
                      src="/icons/wallet.svg"
                      alt="Funny bear"
                      className="sm:mr-2"
                    />
                    <span className={hideTextXs ? `hidden sm:inline` : ""}>
                      Connect wallet
                    </span>
                  </Button>
                );
              }

              if (chain.unsupported) {
                return (
                  <Button
                    className={
                      fullWidth
                        ? "w-full " + (buttonClassName ?? "")
                        : (buttonClassName ?? "")
                    }
                    onClick={switchToDefaultChain}
                  >
                    Switch network to bArtio
                  </Button>
                );
              }

              return (
                <div style={{ display: "flex", gap: 12 }}>
                  {showChainSelector && (
                    <Button
                      variant="outline"
                      onClick={openChainModal}
                      style={{ display: "flex", alignItems: "center" }}
                      type="button"
                      className={
                        fullWidth
                          ? "w-full " + (buttonClassName ?? "")
                          : (buttonClassName ??
                            "" +
                              "h-[40px] text-white bg-card sm:bg-transparent border-0 sm:border sm:!border-mainblack-foreground ")
                      }
                    >
                      {chain.hasIcon && (
                        <div
                          style={{
                            background: chain.iconBackground,
                            width: 12,
                            height: 12,
                            borderRadius: 999,
                            overflow: "hidden",
                            marginRight: 4,
                          }}
                        >
                          {chain.iconUrl && (
                            <Image
                              alt={chain.name ?? "Chain icon"}
                              src={chain.iconUrl}
                              width={12}
                              height={12}
                            />
                          )}
                        </div>
                      )}
                      {chain.name}
                    </Button>
                  )}

                  <div
                    onClick={openAccountModal}
                    className="flex flex-row h-[40px] cursor-pointer text-center bg-card sm:bg-transparent rounded-lg sm:rounded-none px-3 sm:px-0 justify-center items-center"
                  >
                    {label && (
                      <p className="text-xs text-mainblack-foreground">
                        {label}
                      </p>
                    )}
                    <div className="flex flex-row gap-1">
                      <p className="font-medium text-[13px] sm:text-2xl text-white cursor-pointer text-secondary-foreground hover:text-primary">
                        {account.displayName}{" "}
                      </p>{" "}
                      <Image
                        width={20}
                        height={20}
                        src="/icons/dropdown-icon.svg"
                        alt="Success"
                        className="hidden sm:flex"
                      />
                    </div>
                  </div>
                  {/*TODO native balance design*/}
                  {showNativeBalance && account.displayBalance
                    ? ` (${account.displayBalance})`
                    : ""}
                </div>
              );
            })()}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
};

export default ObConnectButton;
