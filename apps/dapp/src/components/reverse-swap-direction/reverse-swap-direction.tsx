import Image from "next/image";
import { useReverseSwapDirection } from "@/hooks/use-reverse-swap-direction";

const ReverseSwapDirection = () => {
  const { reverseSwapDirection } = useReverseSwapDirection();

  return (
    <div className="flex flex-row justify-center">
      <div
        className="rounded-sm cursor-pointer flex justify-center align-middle hover:opacity-90"
        onClick={reverseSwapDirection}
      >
        <Image
          src="/icons/swap.svg"
          height={20}
          width={20}
          alt="Change swap direction"
        />
      </div>
    </div>
  );
};

export default ReverseSwapDirection;
