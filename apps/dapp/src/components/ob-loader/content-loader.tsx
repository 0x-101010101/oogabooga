import React from "react";
import ObLoader from "@/components/ob-loader/ob-loader";

const ContentLoader = () => {
  return (
    <div className="flex flex-row justify-center items-center text-center flex-grow">
      <ObLoader />
    </div>
  );
};

export default ContentLoader;
