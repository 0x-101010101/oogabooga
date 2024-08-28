import { useEffect, useState } from "react";

const BREAKPOINTS: { [key: string]: number } = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
};

type WindowDimension = {
  width: number | undefined;
  height: number | undefined;
};

export const usePageSize = () => {
  const [breakpoint, setBreakpoint] = useState<string>("xs");
  const [windowDimension, setWindowDimension] = useState<WindowDimension>({
    width: undefined,
    height: undefined,
  });
  const [documentDimension, setDocumentDimension] = useState<WindowDimension>({
    width: undefined,
    height: undefined,
  });
  const [isMobile, setIsMobile] = useState(false);
  const [isScrollBar, setIsScrollBar] = useState(false);

  useEffect(() => {
    const calculateBreakpoint = () => {
      const width = window.innerWidth;
      let currentBreakpoint = "xs";

      for (const point in BREAKPOINTS) {
        if (width >= BREAKPOINTS[point]) {
          currentBreakpoint = point;
        } else {
          break;
        }
      }

      setIsMobile(width < 1024);
      setIsScrollBar(window.innerWidth > document.documentElement.clientWidth);

      setWindowDimension({
        width: window.innerWidth ?? undefined,
        height: window.innerHeight ?? undefined,
      });
      setDocumentDimension({
        width: document.body.scrollWidth,
        height: document.body.scrollHeight,
      });
      setBreakpoint(currentBreakpoint);
    };

    calculateBreakpoint();
    window.addEventListener("resize", calculateBreakpoint);

    return () => {
      window.removeEventListener("resize", calculateBreakpoint);
    };
  }, []);

  useEffect(() => {
    setDocumentDimension({
      width: document.body.scrollWidth,
      height: document.body.scrollHeight,
    });
  }, []);

  return {
    breakpoint,
    windowDimension,
    isMobile,
    isScrollBar,
    documentDimension,
  };
};
