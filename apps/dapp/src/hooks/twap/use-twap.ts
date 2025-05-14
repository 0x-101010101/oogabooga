import {
  TwapApiErrors,
  TwapNotificationMessages,
} from '@/app/strategies/lib/constants'
import type {
  UserTwapConsoleWithdraw,
  UserWithdrawSchema,
} from '@/app/strategies/lib/types'
import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObSendTransaction } from '@/hooks/use-ob-send-transaction'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { type Hex, encodeFunctionData, erc20Abi } from 'viem'
import { useSignTypedData } from 'wagmi'
import { useFetchTwapAutomations } from './get-orders/use-fetch-user-automations'
import { useFetchCancelTwapData } from './use-fetch-cancel-twap-data'
import { useFetchTwapConsoleAccount } from './use-fetch-console-account'
import { useFetchTwapGenerationMetaData } from './use-fetch-twap-account-metadata'
import { useFetchTwapAutomationMetaData } from './use-fetch-twap-automation-metadata'
import { usePollDeploymentStatus } from './use-fetch-twap-deployment-status'
import { usePostDeploymentTaskId } from './use-fetch-twap-deployment-task'
import { useIndexTwapTransaction } from './use-index-twapTransaction'
import { useTwapBalance } from './use-twap-balance'
import { useTwapFrequencyAmounts } from './use-twap-frequency-amounts'
import { useWithdrawTwapFunds } from './use-withdraw-twap-funds'

export const useTwap = () => {
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const slippage = useOBPersistedStore.use.slippage()

  const { data: balance } = useTwapBalance(fromToken)
  const { chainId, address } = useObConfig()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const [txHash, setTxHash] = useState<any>(null)
  const [automationIndex, setAutomationIndex] = useState(1)
  const [deploymentData, setDeployment] = useState<any>(null)
  const [twapActivationPending, setTwapActivationPending] = useState(false)
  const [notificationMessage, setNotificationMessage] =
    useState<TwapNotificationMessages>(TwapNotificationMessages.Deposit)

  const { signTypedDataAsync } = useSignTypedData()
  const { mutateAsync: getTwapCancelData } = useFetchCancelTwapData()
  const { mutateAsync: getTwapWithdrawData } = useWithdrawTwapFunds()

  const {
    data: tradeHistory,
    refetch,
    isLoading: isTradeHistoryFetching,
  } = useFetchTwapAutomations()

  const {
    quantity,
    frequencyInSeconds,
    fromTokenAmount,
    totalAmount,
    perIterationAmount,
    clearFormState,
  } = useTwapFrequencyAmounts(fromToken)

  const { twapAccount, isAccountFetching, refetchTwapAccount } =
    useFetchTwapConsoleAccount(fromToken.address)

  const [isWithdrawalLoading, setIsWithdrawalLoading] = useState(false)
  const [confirmations, setConfirmations] = useState<number>(1)

  const { sendTransactionAsync, isPending } = useObSendTransaction({
    successMessage: notificationMessage,
    confirmations: confirmations,
    onError: () => {
      if (isWithdrawalLoading) {
        setIsWithdrawalLoading(false)
      }
      setTwapActivationPending(false)
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] })

      if (notificationMessage === TwapNotificationMessages.Deposit) {
        setTwapActivationPending(false)
      }
      if (notificationMessage === TwapNotificationMessages.TwapInitiated) {
        clearFormState()
      }
      if (notificationMessage === TwapNotificationMessages.Withdrawal) {
        setTwapActivationPending(false)
        setIsWithdrawalLoading(false)
      }
      setTimeout(async () => {
        await refetch()
      }, 1500)
    },
  })

  useIndexTwapTransaction(txHash, !isPending, () => {
    setTxHash(null)
    setTimeout(async () => {
      await refetch()
      setTwapActivationPending(false)
    }, 100)
  })

  const { deploymentStatus, deploymentError } = usePollDeploymentStatus(
    deploymentData,
    () => {
      setTimeout(async () => {
        await refetch()
        await refetchTwapAccount()
        setDeployment(null)
        setTwapActivationPending(false)
      }, 1000)
    },
    () => {
      setDeployment(null)
      setTwapActivationPending(false)
      showDeploymentToast(TwapNotificationMessages.TwapDeployedFailed, 'error')
      setTwapActivationPending(false)
    },
  )

  const { mutateAsync: fetchDeploymentTask, isPending: isDeploymentPending } =
    usePostDeploymentTaskId((taskd: string) => setDeployment(taskd))

  const { twapAccountMeta } = useFetchTwapGenerationMetaData(
    {
      eoa: address,
      quantity,
      frequencyInSeconds,
      fromToken: fromToken,
      toToken: toToken,
      twapAccount,
    },
    !twapAccount?.consoleAddress,
  )

  const { automationMeta } = useFetchTwapAutomationMetaData(
    {
      eoa: address,
      fromTokenAmount: String(totalAmount),
      perIterationAmount: String(perIterationAmount),
      slippage,
      quantity,
      frequencyInSeconds,
      fromToken: fromToken,
      toToken: toToken,
      twapAccount,
    },
    automationIndex,
    !!twapAccount?.consoleAddress,
  )

  const hasSufficientBooga = useMemo(() => {
    if (
      String(automationMeta?.error) === TwapApiErrors.InsufficientBooga ||
      String(twapAccountMeta?.error) === TwapApiErrors.InsufficientBooga
    ) {
      return false
    }
    return true
  }, [automationMeta?.error, twapAccountMeta?.error])

  const handleWithdrawal = useCallback(
    async (params: UserWithdrawSchema) => {
      setNotificationMessage(TwapNotificationMessages.Cancelled)
      const calcellationMetadata = await getTwapCancelData(
        params,
        Number(params.chainId) as any,
      )

      if (!calcellationMetadata) return

      await sendTransactionAsync({
        ...calcellationMetadata,
        data: calcellationMetadata.data as Hex,
        value: 0n,
      })
    },
    [sendTransactionAsync, getTwapCancelData],
  )

  const handleConsoleWithdrawal = useCallback(
    async (params: UserTwapConsoleWithdraw) => {
      if (!balance) return
      setIsWithdrawalLoading(true)

      setNotificationMessage(TwapNotificationMessages.Withdrawal)
      const withdrawalMetadata = await getTwapWithdrawData(
        params,
        Number(params.chainId) as any,
      )

      if (!withdrawalMetadata) {
        setIsWithdrawalLoading(false)
        return
      }

      const txHash = await sendTransactionAsync({
        ...withdrawalMetadata,
        data: withdrawalMetadata.data as Hex,
        value: 0n,
      })
      setTxHash(txHash)
    },
    [sendTransactionAsync, balance, getTwapWithdrawData],
  )

  const transferFundsToSubAccount = useCallback(async () => {
    if (
      !hasSufficientBooga ||
      !twapAccount ||
      !fromTokenAmount ||
      !fromToken ||
      !balance
    ) {
      return
    }
    setNotificationMessage(TwapNotificationMessages.Deposit)
    const account = twapAccount.consoleAddress ?? twapAccount.precomputedAddress
    const amount = BigInt(totalAmount) - balance.value

    await sendTransactionAsync({
      to: fromToken.address,
      data: encodeFunctionData({
        abi: erc20Abi,
        functionName: 'transfer',
        args: [account, amount],
      }),
    })
  }, [
    sendTransactionAsync,
    fromToken,
    fromTokenAmount,
    twapAccount,
    hasSufficientBooga,
    balance,
    totalAmount,
  ])

  const activateTwap = useCallback(async () => {
    if (
      !hasSufficientBooga ||
      !chainId ||
      !twapAccount ||
      !balance ||
      twapAccountMeta?.error ||
      automationMeta?.error
    )
      return

    const numBalance = balance.value
    const needsDeposit = numBalance < totalAmount
    if (twapAccount?.consoleAddress && needsDeposit) {
      setConfirmations(1)
      await transferFundsToSubAccount()
      return
    }

    if (twapAccount.consoleAddress && automationMeta) {
      setConfirmations(4)
      setNotificationMessage(TwapNotificationMessages.TwapInitiated)
      const txHash = await sendTransactionAsync({
        ...automationMeta,
        data: automationMeta.data as Hex,
        value: 0n,
      })
      setTxHash(txHash)
      setAutomationIndex((prevIndex) => prevIndex + 1)
      return
    }

    if (!twapAccountMeta) return
    setConfirmations(1)

    const signature = await signTypedDataAsync({
      domain: {
        verifyingContract:
          twapAccountMeta.signaturePayload.domain.verifyingContract,
        chainId: Number(twapAccountMeta.signaturePayload.domain.chainId),
      },
      types: twapAccountMeta.signaturePayload.types,
      primaryType: twapAccountMeta.signaturePayload.primaryType,
      message: twapAccountMeta.signaturePayload.message,
    })

    setNotificationMessage(TwapNotificationMessages.TwapDeployed)
    await fetchDeploymentTask({
      eoa: address,
      chainId,
      feeToken: fromToken.address,
      feeEstimate: twapAccount.feeEstimate,
      inputToken: fromToken.address,
      inputAmount: '0',
      feeEstimateSignature: twapAccount.feeEstimateSignature as Hex,
      subAccountPolicyCommit: twapAccountMeta.subAccountPolicyCommit,
      subscriptionDraftID: twapAccountMeta.subscriptionDraftID,
      userSignature: signature,
    })
    setTwapActivationPending(true)
  }, [
    signTypedDataAsync,
    twapAccountMeta,
    address,
    fromToken,
    chainId,
    totalAmount,
    twapAccount,
    automationMeta,
    balance,
    hasSufficientBooga,
    sendTransactionAsync,
    fetchDeploymentTask,
    transferFundsToSubAccount,
  ])

  const showDeploymentToast = useCallback(
    (message: TwapNotificationMessages, type: 'success' | 'error') => {
      toast({
        description: Toast({
          type,
          headerMessage: 'Twap Account Deployed',
          text: message,
        }),
        duration: 5000,
      })
    },
    [toast],
  )

  const disableTwapButton = useMemo(() => {
    return Boolean(
      deploymentStatus === 'pending' ||
        deploymentStatus === 'executing' ||
        deploymentError ||
        totalAmount === 0n ||
        (twapAccount?.consoleAddress && Number(balance?.value) < totalAmount),
    )
  }, [deploymentStatus, deploymentError, totalAmount, balance, twapAccount])

  useEffect(() => {
    if (isPending) setTwapActivationPending(true)
  }, [isPending])

  return {
    readyForTransfer: !!twapAccount,
    isAutomationLoading: true,
    disableTwapButton: disableTwapButton || isPending || isDeploymentPending,
    isTransferButtonLoading: isAccountFetching || twapActivationPending,
    transferFundsToSubAccount,
    balance,
    activateTwap,
    tradeHistory,
    refetchTradeHistory: refetch,
    twapAccount,
    hasSufficientBooga,
    handleWithdrawal,
    handleConsoleWithdrawal,
    refetchAutomations: refetch,
    isTradeHistoryFetching,
    isWithdrawalLoading,
  }
}
