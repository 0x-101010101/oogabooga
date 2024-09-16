type PalettePickerProps = {
  palette: string[]
  isActive: boolean
  setActive: (index: number) => void
  index: number
}

const PaletteItem = ({
  palette,
  isActive,
  setActive,
  index,
}: PalettePickerProps) => {
  return (
    <div
      onClick={() => setActive(index)}
      className={`sankey-scrollbar border flex flex-row items-center gap-2.5 w-full overflow-x-scroll hover:border-white hover:cursor-pointer rounded-lg p-2 ${isActive ? ' border-primary' : ''} `}
    >
      {palette.map((color, index) => (
        <div
          key={index}
          className="min-w-6 min-h-6 rounded-xl"
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  )
}

export default PaletteItem
