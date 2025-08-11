import Image from 'next/image'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { isBeraChain } from '@/lib/utils'

const BeraLoader = () => {
  return (
    <div
      className={`flex flex-col justify-center items-center w-full h-full min-w-[550px] min-h-[300px] xl:min-w-[740px] xl:min-h-[400px]`}
    >
      <Image
        src={`/animations/bera-loading${isBeraChain(DEFAULT_CHAIN_ID) ? '' : '-hl'}.gif`}
        alt="Calculating bera"
        width={500}
        height={250}
        className="w-full h-full min-w-[550px] min-h-[360px] xl:min-w-[740px] xl:min-h-[490px] max-w-[550px] max-h-[360px] xl:max-w-[740px] xl:max-h-[490px]"
      />
    </div>
  )
}

export default BeraLoader
