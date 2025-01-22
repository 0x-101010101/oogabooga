export const getBorderColor = (position: number | undefined) => {
  switch (position) {
    case 1:
      return 'border-[#F5C142]'
    case 2:
      return 'border-[#A9A9A9]'
    case 3:
      return 'border-[#A06F5C]'
    default:
      return 'border-[#1a1a1a]'
  }
}
