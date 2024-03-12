'use client'

import SwapIcon from '@/assets/icons/swap.svg'
import { Chart } from "react-google-charts";
import { Input } from '@/components/Input/Input'
import { Router } from '@/components/Router/Router'
import { SwapperTypes } from '@/types/swapper'
import Image from 'next/image'
import { useState } from 'react'
import { useContractWrite } from 'wagmi'
import { useTrade as useApiTrade } from '@sushiswap/react-query'
import {
  Amount, ChainId, Native, Token
} from 'sushi'
import { abi } from '@/utils/abi/routerAbi'
import { useUnit } from 'effector-react'

import {
  $swapperValue, fromInputChanged, swap
} from '@/store/swap/model'
import styles from './Swap.module.scss'

export function Swap() {
  const [isRotating, setIsRotating] = useState(false)

  const swapperValue = useUnit($swapperValue)

   const {
     data: contractData,
     isLoading,
     isSuccess,
     write
   } = useContractWrite({
     address: '0xdCbA37c7fbBbc08ED35104bB54e89C37f5E53F74', // contract abi address
     abi,
     functionName: 'processRoute'
   })

   const fromToken = Native.onChain(80085)
  
   const toToken = new Token({
     chainId: ChainId.BERACHAIN,
     address: '0x1E7a2161fBFcBb4d8ed9CF9B2Aef8873fB83Dd4E',
     decimals: 18
   })

   const { data: apiTradeData } = useApiTrade({
     chainId: ChainId.BERACHAIN,
     fromToken,
     toToken,
     amount: Amount.fromRawAmount<Native>(fromToken, '1000000000000000000'),
     recipient: '0x8675a1C67BD6e644155fC88a8E83Ee84A4a8a8f2', // berachain address
     slippagePercentage: '10',
     enabled: true,
     carbonOffset: false,
     onError: () => {
       console.error('xswap src swap api error')
     }
   })
  console.log(apiTradeData)

  const handleSwapClick = () => {
    setIsRotating(true)
    swap()
    setTimeout(() => setIsRotating(false), 400)
  }
  // let args: any
  // if (apiTradeData !== undefined && apiTradeData.writeArgs !== undefined) {
  //   args = [...apiTradeData.writeArgs.map((e) => e)]
  // }

  //Map<token, share>
  const tokens = new Map<string, number>()
  const legs = apiTradeData?.route?.legs
  const sankeyData = [
    ["From", "To", "Weight"],
    ...(legs?.map(({ tokenTo, tokenFrom, absolutePortion }) => {
    const fromShare = tokens.get(tokenFrom.symbol) || 1;
    const normalizedShare = fromShare * absolutePortion
    tokens.set(tokenTo.symbol, (tokens.get(tokenTo.symbol) || 0) + normalizedShare)
    return [tokenFrom.symbol, tokenTo.symbol, normalizedShare]
  }) || [])]
  console.log(sankeyData)


  return (
    <div className={styles.root}>
      {sankeyData && <Chart
        chartType="Sankey"
        width="100%"
        height="400px"
        data={sankeyData}
                       options={{
                         sankey: {
                           node: {
                             nodePadding: 10,
                           }
                         }
        }}
      />}

      <div className={styles.titleContainer}>
        <span className={styles.title}>Swap</span>
        {/* <span className={styles.underTitle}> */}
        {/*   Ooga Booga Crypto Index Exchange */}
        {/* </span> */}
      </div>
      <div className={styles.swapper}>
        {/* <div> */}
        {/*   <button onClick={() => write({ */}
        {/*     args, */}
        {/*     value: apiTradeData?.value */}
        {/*   })} */}
        {/*   > */}
        {/*     Swap */}
        {/*   </button> */}
        {/*   {isLoading && <div>Loading...</div>} */}
        {/*   {isSuccess && ( */}
        {/*   <div> */}
        {/*     Transaction: */}
        {/*     {JSON.stringify(contractData)} */}
        {/*   </div> */}
        {/*   )} */}
        {/* </div> */}

        <div className={styles.inputsContainer}>
          <Input
            type={SwapperTypes.Transfer}
            token={swapperValue.from.token}
            amount={swapperValue.from.amount}
            amountInDollars={swapperValue.from.amountInDollars}
            onChange={(e) => fromInputChanged(parseInt(e.target.value, 10))}
          />
          <div
            className={styles.swapContainer}
            onClick={handleSwapClick}
          >
            <Image
              src={SwapIcon}
              height={24}
              width={24}
              alt="swap"
              className={
                    isRotating
                      ? `${styles.swapIcon} ${styles.rotating}`
                      : styles.swapIcon
                  }
            />
          </div>
          <Input
            type={SwapperTypes.Receive}
            token={swapperValue.to.token}
            amount={swapperValue.to.amount}
            amountInDollars={swapperValue.to.amountInDollars}
            onChange={(e) => fromInputChanged(parseInt(e.target.value, 10))}
          />

          <div className={styles.bottom}>
            <div className={styles.details}>
              <div className={styles.detail}>
                <span className={styles.key}>Spillage tolerance</span>
                <span className={styles.value}>1.00%</span>
              </div>
              <div className={styles.detail}>
                <span className={styles.key}>Gas fee</span>
                <span className={styles.value}>$43.67</span>
              </div>
            </div>
            <div className={styles.swapButton}>
              <span className={styles.swapButtonText}>
                Swap&nbsp;
                {swapperValue.from.token.name}
              </span>
            </div>
            <Router />
            <div className={styles.routeInfo}>
              Best price route costs - $0.69 in gas. This route optimizes your
              total output by considering
              split routes, multiple hops, and the
              gas cost of each step.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
