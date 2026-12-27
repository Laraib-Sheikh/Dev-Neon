"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { games, type Game } from "@/lib/games";

// The games visitors can see, in order. The server decides this (lib/gameSettings.ts).
const VisibleGames = createContext<Game[]>(games);
export const useGames = () => useContext(VisibleGames);

export function GamesProvider({ slugs, children }: { slugs: string[]; children: ReactNode }) {
  const list = useMemo(() => slugs.flatMap((slug) => games.find((g) => g.slug === slug) ?? []), [slugs]);
  return <VisibleGames.Provider value={list}>{children}</VisibleGames.Provider>;
}
