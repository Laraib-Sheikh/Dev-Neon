"use client";

import { useEffect, useState } from "react";

// True only in the browser, on md+ screens, when the user hasn't asked for
// reduced motion. Starts false so the server render uses the light fallback.
export default function useRichMotion() {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setOk(wide.matches && !calm.matches);
    update();
    wide.addEventListener("change", update);
    calm.addEventListener("change", update);
    return () => {
      wide.removeEventListener("change", update);
      calm.removeEventListener("change", update);
    };
  }, []);

  return ok;
}
