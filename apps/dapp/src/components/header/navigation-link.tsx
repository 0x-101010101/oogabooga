import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavigationLinkProps = {
  address: string;
  text: string;
  active?: boolean;
  classes?: string;
};

const NavigationLink = ({
  address,
  active,
  text,
  classes,
}: NavigationLinkProps) => {
  const pathname = usePathname();

  return (
    <Link href={address} legacyBehavior passHref>
      <a
        onClick={
          pathname === address ? () => window.location.reload() : undefined
        }
        className={
          (classes ? classes + " " : "") +
          `${active ? "text-white" : "text-mainblack-foreground"} px-3 hover:text-white cursor-pointer text-sm`
        }
      >
        {text}
      </a>
    </Link>
  );
};

export default NavigationLink;
