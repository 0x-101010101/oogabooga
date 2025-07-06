import { Howl } from 'howler'
import { useCallback, useRef } from 'react'
import { useOBPersistedStore } from '@/store/persisted-store'

export const usePlugSound = () => {
  const isSound = useOBPersistedStore.use.isSound()

  const sound = useRef<Howl | null>(null)

  const playPlugSound = useCallback(() => {
    if (!isSound) return
    const soundIndex = Math.floor(Math.random() * 3) + 1

    sound.current = new Howl({
      src: [`/sound/plug-gang-shit/plug-${soundIndex}.mp3`],
      sprite: {
        plug: [0, 15000],
      },
    })

    sound.current.play('plug')
  }, [isSound])

  const stopPlugSound = useCallback(() => {
    if (sound.current) {
      sound.current.stop()
    }
  }, [])

  return { playPlugSound, stopPlugSound }
}
