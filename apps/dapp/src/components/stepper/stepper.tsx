import React from "react";
import Image from "next/image";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface StepperProps {
  steps: string[];
  activeStep: number;
}

const Stepper = ({ steps, activeStep }: StepperProps) => {
  return (
    <div className="flex justify-between items-center mt-4">
      {steps.map((step, index) => (
        <React.Fragment key={index}>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={`flex text-[12px] text-[#4e3c27] items-center justify-center w-[20px] h-[20px] rounded-full border-1 ${
                    index <= activeStep
                      ? "bg-primary border-primary"
                      : "bg-[#404040] text-[#7d7d7d] border-gray-300"
                  }`}
                >
                  {index < activeStep ? (
                    <Image
                      src="/icons/step-success.svg"
                      alt="ok"
                      width={10}
                      height={10}
                    />
                  ) : (
                    index + 1
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>{step}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {index < steps.length - 1 && (
            <div
              className={`flex-1 h-[2px] ${
                index < activeStep ? "bg-primary" : "bg-[#404040]"
              }`}
            ></div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

export default Stepper;
