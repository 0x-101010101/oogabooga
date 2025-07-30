import type { Hash } from 'viem'
import { useErrorToast } from '@/hooks/use-error-toast'
import {
  EXCLUDED_ERROR_MESSAGES,
  TRANSACTION_ERROR_MESSAGE,
  USER_REJECTED_ERROR_MESSAGE,
} from '@/lib/constants/constants'
import { isExcludedError } from '@/lib/utils'

export const useSwapErrorToast = () => {
  const { showErrorToast } = useErrorToast()

  const showSwapErrorToast = (e: any, hash?: Hash) => {
    if (e && !isExcludedError(e)) {
      showErrorToast(TRANSACTION_ERROR_MESSAGE, 'error', hash)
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
