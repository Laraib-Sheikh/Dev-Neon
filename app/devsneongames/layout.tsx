// Dark, full-width shell for the games section. The negative margin closes the
// gap the footer leaves on the light pages.
export default function GamesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-night text-paper -mb-32 min-h-[calc(100svh-4rem)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 pb-20">{children}</div>
    </div>
  );
}
