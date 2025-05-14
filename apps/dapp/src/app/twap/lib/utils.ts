export const formatDuration = (durationInSeconds: string | number): string => {
  const seconds = Number(durationInSeconds)

  if (Number.isNaN(seconds) || seconds < 0) {
    return 'Invalid'
  }

  if (seconds >= 86400) {
    const days = Math.floor(seconds / 86400)
    return `${days}d`
  }

  if (seconds >= 3600) {
    const hours = Math.floor(seconds / 3600)
    return `${hours}h`
  }

  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60)
    return `${minutes}m`
  }

  return `${seconds}s`
}

export const formatDate = (date: string): string =>
  new Date(date)
    .toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    .replace(',', ':')
