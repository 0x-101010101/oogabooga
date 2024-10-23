import Image from 'next/image'

const ErrorState = () => {
  return (
    <div className="flex flex-col justify-center items-center w-full h-full">
      <Image src="/sad-bera.png" alt="Sad Bera" width={200} height={200} />
      <p className="text-[35px] relative top-[-25px] text-white font-medium">
        Oops! Wrong code used
      </p>
      <p className="relative top-[-25px]  text-gray-500 text-center">
        Please use the correct code and try again{' '}
      </p>
    </div>
  )
}

export default ErrorState
