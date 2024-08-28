import React from "react";
import ObCard from "@/components/ob-card/ob-card";
import CooldownTable from "@/app/stake/cooldowns/cooldown-table";

const Cooldowns = () => {
  return (
    <ObCard
      containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[463px] m-0"
      contentClasses="pb-2 border-none"
      content={<CooldownTable />}
    />
  );
};

export default Cooldowns;
