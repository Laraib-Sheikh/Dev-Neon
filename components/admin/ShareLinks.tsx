"use client";

import { useState } from "react";
import { Panel, quiet, type Names } from "@/components/admin/parts";
import { SITE_URL } from "@/lib/site";

// The short addresses are made in next.config.mjs.
const PLACES = [["ig", "Instagram"], ["tt", "TikTok"], ["yt", "YouTube"], ["fb", "Facebook"], ["wa", "WhatsApp"]];

// Links that tell the dashboard which app a visitor came from.
export default function ShareLinks({ names }: { names: Names }) {
  const [slug, setSlug] = useState("");
  const [note, setNote] = useState("");

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setNote(`Copied ${url}`);
    } catch {
      setNote("Copying did not work. Select the link and copy it yourself.");
    }
  };

  return (
    <Panel title="Links for your posts">
      <p className="max-w-[70ch] text-sm text-paper/65">
        Use the link of the app you post in, also in your profile there. Visitors who open it are counted under that app.
      </p>
      <label className="mt-4 block text-sm">
        <span className="text-paper/65">The link opens</span>
        <select
          value={slug}
          onChange={(e) => { setSlug(e.target.value); setNote(""); }}
          className="mt-1.5 block h-10 w-full max-w-xs rounded-lg bg-[#1a2d26] px-3 text-paper focus-visible:outline-neon"
        >
          <option value="">Home page</option>
          {Object.entries(names).map(([s, name]) => <option key={s} value={s}>{name}</option>)}
        </select>
      </label>
      <ul className="mt-4 grid gap-2">
        {PLACES.map(([short, app]) => {
          const url = `${SITE_URL}/${short}${slug && `/${slug}`}`;
          return (
            <li key={short} className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="w-24 text-sm font-medium">{app}</span>
              <code className="min-w-0 flex-1 break-all text-sm text-paper/85">{url}</code>
              <button type="button" onClick={() => copy(url)} aria-label={`Copy the ${app} link`} className={quiet}>Copy</button>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="mt-3 min-h-5 break-all text-sm text-neon">{note}</p>
    </Panel>
  );
}
