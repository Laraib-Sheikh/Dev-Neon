"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { trackPage } from "@/lib/activityTracker";
import "@/lib/firstPage"; // must load with the first page

// Private pages carry a data-private mark and are left out of every count.
const skipPrivate = <T,>(event: T) => (document.querySelector("[data-private]") ? null : event);

function PageWatcher() {
  const address = `${usePathname()}?${useSearchParams()}`;
  useEffect(trackPage, [address]);
  return null;
}

export default function SiteStats({ activity }: { activity: boolean }) {
  return (
    <>
      {/* Visitor counts. See them under Analytics in the Vercel dashboard. */}
      <Analytics beforeSend={skipPrivate} />
      {/* Page speed scores. See them under Speed Insights in the Vercel dashboard. */}
      <SpeedInsights beforeSend={skipPrivate} />
      {/* Pages and playing time, for the owner's own dashboard. */}
      {activity && (
        <Suspense fallback={null}>
          <PageWatcher />
        </Suspense>
      )}
    </>
  );
}
