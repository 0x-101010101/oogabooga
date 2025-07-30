import {
  MAX_SUCCESS_TOAST_DURATION,
  SUCCESS_TOAST_DURATION,
} from '@/lib/constants/constants'
import { useOBPersistedStore } from '@/store/persisted-store'

export const useToastDuration = () => {
  const isAutoHideTxReceipt = useOBPersistedStore.use.isAutoHideTxReceipt()

  const duration = isAutoHideTxReceipt
    ? SUCCESS_TOAST_DURATION
    : MAX_SUCCESS_TOAST_DURATION

  return {
    duration,
  }
}
