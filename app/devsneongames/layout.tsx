import GamesShell from "@/components/GamesShell";
import { visibleGames } from "@/lib/gameSettings";

export default async function GamesLayout({ children }: { children: React.ReactNode }) {
  return <GamesShell slugs={(await visibleGames()).map((g) => g.slug)}>{children}</GamesShell>;
}
