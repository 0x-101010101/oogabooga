import CreateNotificationForm from '@/components/notifications/create-notification-form'
import NotificationsList from '@/components/notifications/notifications-list'

const Notifications = () => {
  return (
    <div>
      <CreateNotificationForm />
      <NotificationsList />
    </div>
  )
}

export default Notifications
