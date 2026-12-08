"use client";

import { useEffect } from "react";

let lockCount = 0;
let savedScrollY = 0;

export function useScrollLock(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const body = document.body;
    const html = document.documentElement;
    if (lockCount === 0) savedScrollY = window.scrollY;
    body.style.position = "fixed";
    body.style.top = `-${savedScrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    lockCount += 1;
    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        body.style.position = "";
        body.style.top = "";
        body.style.left = "";
        body.style.right = "";
        body.style.width = "";
        body.style.overflow = "";
        html.style.overflow = "";
        html.style.overscrollBehavior = "";
        window.scrollTo(0, savedScrollY);
      }
    };
  }, [open]);
}
