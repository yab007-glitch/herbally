"use client";

import { useEffect } from "react";
import { logger } from "@/lib/utils/logger";

export function SWRegistration() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      const registerSw = () => {
        navigator.serviceWorker.register("/sw.js").catch((error) => {
          logger.error("sw_registration_failed", {
            error: error instanceof Error ? error.message : String(error),
          });
        });
      };

      if (document.readyState === "complete") {
        registerSw();
        return;
      }

      window.addEventListener("load", registerSw);
      return () => {
        window.removeEventListener("load", registerSw);
      };
    }
  }, []);

  return null;
}
