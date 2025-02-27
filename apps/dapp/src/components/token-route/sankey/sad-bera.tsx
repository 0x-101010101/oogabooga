import Image from 'next/image'

type SadBeraProps = {
  message: string
}
const SadBera = ({ message }: SadBeraProps) => {
  return (
    <div
      className={`flex flex-col justify-center items-center w-full h-full lg:min-w-[550px] lg:min-h-[300px] xl:min-w-[740px] xl:min-h-[400px]`}
    >
      <Image src="/sad-bera.png" alt="Sad Bera" width={400} height={400} />
      <p className="relative top-[-75px] text-gray-500 text-center">
        {message}
      </p>
    </div>
  )
}

export default SadBera
