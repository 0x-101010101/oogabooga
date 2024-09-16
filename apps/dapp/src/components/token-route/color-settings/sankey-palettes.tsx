import { SANKEY_PALETTES } from '@/components/token-route/color-settings/palette'
import PaletteItem from '@/components/token-route/color-settings/pallette-picker'
import { useOBPersistedStore } from '@/store/persisted-store'

const SankeyPalettes = () => {
  const activePalette = useOBPersistedStore.use.sankeyPalette()
  const setSankeyPalette = useOBPersistedStore.use.setSankeyPalette()

  return (
    <>
      {SANKEY_PALETTES.map((palette, index) => (
        <PaletteItem
          palette={palette}
          key={index}
          isActive={activePalette === index}
          setActive={() => setSankeyPalette(index)}
          index={index}
        />
      ))}
    </>
  )
}

export default SankeyPalettes
