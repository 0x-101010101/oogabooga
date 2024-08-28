"use client";

import React from "react";
import { useOBPersistedStore } from "@/store/persisted-store";
import * as Switch from "@radix-ui/react-switch";
import Image from "next/image";

const SoundButton = () => {
  const isSound = useOBPersistedStore.use.isSound();
  const toggleSound = useOBPersistedStore.use.toggleSound();

  return (
    <Switch.Root
      className="relative w-[60px] h-[30px] rounded-full bg-[#404040] px-2 py-1 data-[state=checked]:bg-[#514a2f]"
      onCheckedChange={toggleSound}
      checked={isSound}
    >
      <Switch.Thumb className="bg-primary block w-[20px] h-[20px] bg-black rounded-full shadow transform transition-transform data-[state=checked]:translate-x-6" />
      <div
        className={`absolute top-0 left-0 flex items-center ${isSound ? "justify-start" : "justify-end"} w-full h-full pointer-events-none px-3`}
      >
        {isSound ? (
          <Image
            src="/icons/sound-off.svg"
            alt="Sound off"
            width={15}
            height={15}
          />
        ) : (
          <Image
            src="/icons/sound-on.svg"
            alt="Sound on"
            width={15}
            height={15}
          />
        )}
      </div>
    </Switch.Root>
  );
};

export default SoundButton;
