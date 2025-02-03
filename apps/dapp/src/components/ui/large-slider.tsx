import { cn } from '@/lib/utils'
import * as SliderPrimitive from '@radix-ui/react-slider'
import * as React from 'react'

interface SliderProps
  extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  thumbText?: string
  stepDots?: number[]
}

const LargeSlider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  SliderProps
>(({ className, thumbText, stepDots = [], ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn(
      'relative flex w-full touch-none select-none items-center',
      className,
    )}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-[20px] w-full grow overflow-hidden rounded-full bg-secondary bg-[#404040]!">
      <div className="absolute flex justify-between w-full top-[40%]">
        {stepDots.map((_, index) => (
          <div
            key={index}
            className=" h-[5px] w-[5px] bg-gray-500 rounded-full mx-2 "
          />
        ))}
      </div>
      <SliderPrimitive.Range className="absolute h-full bg-primary" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb className="block h-[30px] w-[40px] text-center leading-[30px] text-[#030303] text-[10px] shadow-slider rounded-full bg-primary ring-offset-background transition-colors focus-visible:outline-hidden focus-visible:ring-0  focus-visible:ring-offset-0 disabled:pointer-events-none disabled:opacity-50">
      {thumbText}
    </SliderPrimitive.Thumb>
  </SliderPrimitive.Root>
))
LargeSlider.displayName = SliderPrimitive.Root.displayName

export { LargeSlider }
