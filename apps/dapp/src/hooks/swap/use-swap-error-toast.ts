import type { Hash } from 'viem'
import { useErrorToast } from '@/hooks/use-error-toast'
import {
  EXCLUDED_ERROR_MESSAGES,
  TRANSACTION_ERROR_MESSAGE,
  USER_REJECTED_ERROR_MESSAGE,
} from '@/lib/constants/constants'
import { isExcludedError } from '@/lib/utils'

const RPC_ERROR_MESSAGE = 'RPC is having issues, try changing your RPC'
const CHAINLIST_RPC_LINK = {
  text: 'Chainlist RPCs',
  href: 'https://chainlist.org/?search=hyperevm',
}
const RPC_ERROR_NAME = 'InternalRpcError'

export const useSwapErrorToast = () => {
  const { showErrorToast } = useErrorToast()

  const showSwapErrorToast = (e: any, hash?: Hash) => {
    if (e && !isExcludedError(e)) {
      if (e?.cause?.name?.includes(RPC_ERROR_NAME)) {
        showErrorToast(
          RPC_ERROR_MESSAGE,
          'error',
          hash,
          undefined,
          CHAINLIST_RPC_LINK,
        )
      } else {
        showErrorToast(TRANSACTION_ERROR_MESSAGE, 'error', hash)
      }
    } else if (
      e &&
      (e as { shortMessage: string })?.shortMessage?.includes(
        EXCLUDED_ERROR_MESSAGES[0],
      )
    ) {
      showErrorToast(USER_REJECTED_ERROR_MESSAGE, 'warning', undefined)
    }
  }

  return {
    showSwapErrorToast,
  }
}
