'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Logo } from '@/components/imgs/logo'
import Stats from '@/components/stats/stats'
import { usePageSize } from '@/hooks/use-page-size'
import { BeraLogo } from '../imgs/bera-logo'
import { HLLogo } from '../imgs/hl-logo'
import MusicPlayer from '../music-player/music-player'
import '@/styles/spinner.css'

const Main = () => {
  const { isMobile, windowDimension } = usePageSize()
  const [isVideoLoaded, setIsVideoLoaded] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  const bottomBlockHeight =
    windowDimension.height && windowDimension.height < 900
      ? 150
      : isMobile
        ? 150
        : 255

  // biome-ignore lint/correctness/useExhaustiveDependencies: video ref dependency not needed
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleVideoReady = () => {
      setIsVideoLoaded(true)
    }

    video.addEventListener('loadeddata', handleVideoReady)
    video.addEventListener('canplay', handleVideoReady)
    video.addEventListener('playing', handleVideoReady)

    if (video.readyState >= 4) {
      handleVideoReady()
    }

    const timeoutId = setTimeout(() => {
      if (!isVideoLoaded) {
        setIsVideoLoaded(true)
      }
    }, 10000)

    return () => {
      video.removeEventListener('loadeddata', handleVideoReady)
      video.removeEventListener('canplay', handleVideoReady)
      video.removeEventListener('playing', handleVideoReady)
      clearTimeout(timeoutId)
    }
  }, [])

  return (
    <div className="z-10 flex flex-col justify-center w-full items-center text-center grow mb-2 gap-4 relative">
      <div className="absolute top-4 right-4 z-40">
        <MusicPlayer src="/audio/ooga-chillout-zone.mp3" />
      </div>

      <div className="w-full h-full rounded-xl z-10 relative overflow-hidden">
        <div
          className="hidden! lg:flex! absolute top-0 left-1/2 transform -translate-x-1/2 z-30 px-8 py-4 shadow-lg flex flex-row justify-center items-center"
          style={{
            backgroundImage: 'url("/brow.svg")',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
            backgroundSize: 'contain',
            width: '400px',
            height: '50px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <p className="text-white text-[17px] 2xl:text-[18px] font-light">
            Explore the world of Ooga Booga.
          </p>
        </div>

        {!isVideoLoaded && (
          <div className="absolute inset-0 bg-black flex items-center justify-center z-20">
            <div className="spinner">
              <div className="double-bounce1" />
              <div className="double-bounce2" />
            </div>
          </div>
        )}

        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          className="absolute top-0 left-0 w-full h-full object-cover"
        >
          <source src="/blocks/bg-video.mp4" type="video/mp4" />
        </video>

        <div className="absolute inset-0 items-center justify-center flex flex-col gap-4 lg:gap-10">
          <Logo width={isMobile ? 100 : 90} height={isMobile ? 80 : 90} />
          {isVideoLoaded && (
            <h1 className="audiowide-regular uppercase text-4xl md:text-8xl md:leading-[5rem]    text-white opacity-80 z-20">
              <span>OOGA BOOGA</span>
            </h1>
          )}
          <Stats />
        </div>
      </div>
      <div className="flex flex-col lg:flex-row w-full gap-6 z-10 relative">
        <Link
          href="https://berachain.oogabooga.io/"
          target="_blank"
          className="group relative w-full rounded-xl bg-cover bg-center  flex items-center justify-center"
          style={{ height: `${bottomBlockHeight}px` }}
          aria-label="Bera Link"
        >
          <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-[#E2A141] to-[#E2A141] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="absolute inset-[4px] rounded-lg bg-cover bg-center bg-[url('/blocks/bera-new.png')]" />
          <BeraLogo
            width={isMobile ? 90 : 130}
            height={80}
            className="fill-[#FFFFFF] group-hover:fill-[#EE6330] relative z-10 transition-colors duration-500"
          />
        </Link>
        <Link
          href="https://hyperliquid.oogabooga.io/"
          target="_blank"
          className="group relative w-full rounded-xl bg-cover bg-center  flex items-center justify-center"
          style={{ height: `${bottomBlockHeight}px` }}
          aria-label="HL Link"
        >
          <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-[#7DFFEE] to-[#7DFFEE] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="absolute inset-[4px] rounded-lg bg-cover bg-center bg-[url('/blocks/hype-new.png')]" />
          <HLLogo
            width={isMobile ? 70 : 100}
            height={100}
            className="fill-white group-hover:fill-[#7DFFEE] relative z-10 transition-colors duration-500"
          />
        </Link>
      </div>
    </div>
  )
}

export default Main
