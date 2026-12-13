"use client";

import { useEffect } from "react";
import { trackContactClick } from "@/utils/fbpixel";

export default function MetaContactTracking() {
  useEffect(() => {
    document.addEventListener("click", trackContactClick, true);
    return () => document.removeEventListener("click", trackContactClick, true);
  }, []);
  return null;
}
