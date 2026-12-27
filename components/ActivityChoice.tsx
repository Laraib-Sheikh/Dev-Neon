"use client";

import { useEffect, useState } from "react";
import { activityOff, setActivityOff } from "@/lib/activityTracker";

// Lets a visitor stop the activity statistics in this browser.
export default function ActivityChoice() {
  const [off, setOff] = useState<boolean | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => setOff(activityOff()), []);

  const change = () => {
    if (!setActivityOff(!off)) return setNote("Your browser blocks saving on this site, so this choice cannot be kept.");
    setOff(!off);
    setNote(off ? "Activity statistics are on again in this browser." : "Done. This browser is no longer counted.");
  };

  return (
    <div className="mt-4">
      <button type="button" onClick={change} disabled={off === null} className="rounded-md bg-white/10 px-4 py-2.5 font-medium text-paper hover:bg-white/20 focus-visible:outline-neon">
        {off ? "Turn activity statistics on" : "Turn activity statistics off"}
      </button>
      <p role="status" className="mt-2 text-sm text-paper/70">{note}</p>
    </div>
  );
}
