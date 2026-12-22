import GamesShell from "@/components/GamesShell";

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  return <GamesShell>{children}</GamesShell>;
}
