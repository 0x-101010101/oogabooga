import ObCard from '@/components/ob-card/ob-card'

const FlyingBera = () => {
  return (
    <ObCard
      containerClasses="flex flex-col flex-1 lg:min-w-[520px] xl:min-w-[620px] w-full xl:max-w-[520px] xl:max-w-[620px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden bg-[url('/flying-bera.png')] bg-top bg-[length:360px] bg-no-repeat bg-card bg-transparent! border-none"
      contentClasses="flex flex-col justify-center items-center p-2! border-none grow min-h-[150px] max-h-[150px]"
      content={null}
    />
  )
}

export default FlyingBera
