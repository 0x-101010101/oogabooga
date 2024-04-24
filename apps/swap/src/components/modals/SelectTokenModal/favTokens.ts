const FAV_ITEMS = 'fav-tokens'

export const handleGetFav = () => {
  const items = localStorage.getItem(FAV_ITEMS)
  const parsedItems = items ? JSON.parse(items) : []

  return parsedItems
}

export const handleAddToFav = (token: string) => {
  const parsedItems = handleGetFav()
  const newItems = JSON.stringify([...parsedItems, token])

  localStorage.setItem(FAV_ITEMS, newItems)
}

export const handleRemoveFromFav = (token: any) => {
  const parsedItems = handleGetFav()
  const filtered = parsedItems.filter((item: any) => item.id !== token.id)
  const newItems = JSON.stringify(filtered)

  localStorage.setItem(FAV_ITEMS, newItems)

  return filtered
}
