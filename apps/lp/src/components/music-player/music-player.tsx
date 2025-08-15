'use client'

import { useEffect, useRef, useState } from 'react'
import { PauseIcon, PlayIcon, VolumeMutedIcon, VolumeOnIcon } from './icons'

interface MusicPlayerProps {
  src: string
  className?: string
}

const MusicPlayer = ({ src, className = '' }: MusicPlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [showPlayPrompt, setShowPlayPrompt] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleAudioPlay = () => setIsPlaying(true)
    const handleAudioPause = () => setIsPlaying(false)
    const handleAudioEnded = () => setIsPlaying(false)

    audio.addEventListener('play', handleAudioPlay)
    audio.addEventListener('pause', handleAudioPause)
    audio.addEventListener('ended', handleAudioEnded)

    const playAudio = async () => {
      try {
        await audio.play()
        setShowPlayPrompt(false)
      } catch (_error) {
        setShowPlayPrompt(true)
      }
    }

    const timeoutId = setTimeout(playAudio, 1000)

    return () => {
      audio.removeEventListener('play', handleAudioPlay)
      audio.removeEventListener('pause', handleAudioPause)
      audio.removeEventListener('ended', handleAudioEnded)
      clearTimeout(timeoutId)
    }
  }, [])

  const toggleAudio = () => {
    const audio = audioRef.current
    if (!audio) return

    if (isPlaying) {
      audio.pause()
    } else {
      audio.play()
      setShowPlayPrompt(false) // Hide prompt once user interacts
    }
  }

  const toggleMute = () => {
    const audio = audioRef.current
    if (!audio) return

    audio.muted = !audio.muted
    setIsMuted(audio.muted)
  }

  return (
    <>
      {/** biome-ignore lint/a11y/useMediaCaption: <explanation> */}
      <audio ref={audioRef} loop preload="auto" src={src} />

      <div className={`flex gap-2 ${className} relative`}>
        {showPlayPrompt && (
          <div className="absolute top-1/2 -translate-y-1/2 -left-48 bg-black/80 backdrop-blur-sm text-white px-4 py-3 rounded-lg border border-white/20 shadow-2xl text-sm whitespace-nowrap animate-pulse">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-orange-500 rounded-full animate-ping" />
              <span className="font-light">Click to play music</span>
              <span className="text-orange-400">🎵</span>
            </div>
            <div className="absolute top-1/2 -translate-y-1/2 -right-2 w-0 h-0 border-t-4 border-b-4 border-l-4 border-t-transparent border-b-transparent border-l-black/80" />
          </div>
        )}
        <button
          onClick={toggleAudio}
          className={`${
            showPlayPrompt
              ? 'bg-orange-500/80 hover:bg-orange-600/90 animate-pulse ring-2 ring-orange-300'
              : 'bg-black/50 hover:bg-black/70'
          } text-white p-2 rounded-full transition-all duration-300 backdrop-blur-sm relative`}
          aria-label={isPlaying ? 'Pause music' : 'Play music'}
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button
          onClick={toggleMute}
          className="bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors duration-300 backdrop-blur-sm"
          aria-label={isMuted ? 'Unmute music' : 'Mute music'}
        >
          {isMuted ? <VolumeMutedIcon /> : <VolumeOnIcon />}
        </button>
      </div>
    </>
  )
}

export default MusicPlayer
