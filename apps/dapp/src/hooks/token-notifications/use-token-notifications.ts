import { useMemeSwapNotification } from '@/hooks/token-notifications/use-meme-swap-notification'
import { usePlugTokenNotification } from '@/hooks/token-notifications/use-plug-token-notification'

export const useTokenNotifications = () => {
  usePlugTokenNotification()
  useMemeSwapNotification()
}
