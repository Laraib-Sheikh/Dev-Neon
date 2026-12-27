import type { Metadata } from "next";
import { cookies } from "next/headers";
import AdminDashboard from "@/components/admin/AdminDashboard";
import AdminLogin from "@/components/admin/AdminLogin";
import { adminProblems, isAdmin } from "@/lib/adminAuth";
import { games } from "@/lib/games";
import { statsReady } from "@/lib/statsStore";

// Private. Nothing on the site links here, and it is not in the sitemap or robots.txt.
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Sign in",
  description: "",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminPage() {
  return (
    // data-private keeps this page out of the visitor numbers.
    <div data-private className="games-shell min-h-[100svh] bg-night text-paper">
      {isAdmin(cookies()) ? (
        <AdminDashboard games={games.map(({ slug, name, genre, cover }) => ({ slug, name, genre, cover }))} connected={statsReady} />
      ) : (
        <AdminLogin problems={adminProblems} />
      )}
    </div>
  );
}
