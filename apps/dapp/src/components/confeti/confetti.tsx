"use client";

import React, { useEffect } from "react";
import { useOBStore } from "@/store/store";
import ReactConfetti from "react-confetti";
import { usePageSize } from "@/hooks/use-page-size";

const Confetti = () => {
  const isConfettiVisible = useOBStore.use.isConfettiVisible();
  const setConfettiVisible = useOBStore.use.setConfettiVisible();
  const { documentDimension, windowDimension, isMobile } = usePageSize();

  useEffect(() => {
    if (isConfettiVisible) {
      setConfettiVisible(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isConfettiVisible) {
      const timeout = setTimeout(() => {
        setConfettiVisible(false);
      }, 5000);
      return () => clearTimeout(timeout);
    }
  }, [isConfettiVisible, setConfettiVisible]);

  if (!isConfettiVisible) return null;

  return (
    <ReactConfetti
      height={documentDimension.height}
      width={(windowDimension.width ?? 0) - (isMobile ? 0 : 20)}
      style={{ zIndex: 1000 }}
      recycle={false}
      tweenDuration={5000}
      initialVelocityX={(Math.random() * 2 - 1) * 10}
      initialVelocityY={(Math.random() * 2 - 1) * 10}
    />
  );
};

export default Confetti;
