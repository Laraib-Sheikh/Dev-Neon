// PORTFOLIO HIDDEN: only the games are listed. To restore every page, delete this
// block and uncomment the original below.
import type { MetadataRoute } from "next";
import { visibleGames } from "@/lib/gameSettings";
import { MIN_LISTED } from "@/lib/categories";
import { genresOf } from "@/lib/games";
import { GAMES_PATH, SITE_URL, categoryPath } from "@/lib/site";

// Made on each request, so a hidden game leaves the list at once.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const games = await visibleGames();
  const categories = genresOf(games).filter((genre) => games.filter((g) => g.genre === genre).length >= MIN_LISTED);
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    ...categories.map((genre) => ({
      url: `${SITE_URL}${categoryPath(genre)}`,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...games.map((g) => ({
      url: `${SITE_URL}${GAMES_PATH}/${g.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];
}

/* ---------- Original sitemap ---------- */

// import type { MetadataRoute } from "next";
// import { caseStudies } from "@/lib/data";
// import { templates } from "@/lib/templates";
// import { games } from "@/lib/games";
// import { categories, getAllPosts } from "@/lib/blog";
// import { GAMES_PATH, SITE_URL } from "@/lib/site";
//
// export default function sitemap(): MetadataRoute.Sitemap {
//   const posts = getAllPosts();
//   const latest = posts[0]?.updated ?? posts[0]?.date;
//
//   const pages = ["", "/services", "/work", "/templates", GAMES_PATH, "/about", "/contact"].map((p) => ({
//     url: `${SITE_URL}${p}`,
//     changeFrequency: "monthly" as const,
//     priority: p === "" ? 1 : 0.8,
//   }));
//
//   return [
//     ...pages,
//     ...caseStudies.map((s) => ({
//       url: `${SITE_URL}/work/${s.slug}`,
//       changeFrequency: "yearly" as const,
//       priority: 0.6,
//     })),
//     ...templates.map((t) => ({
//       url: `${SITE_URL}/templates/${t.slug}`,
//       changeFrequency: "monthly" as const,
//       priority: 0.7,
//     })),
//     ...games.map((g) => ({
//       url: `${SITE_URL}${GAMES_PATH}/${g.slug}`,
//       changeFrequency: "monthly" as const,
//       priority: 0.6,
//     })),
//     { url: `${SITE_URL}/blog`, lastModified: latest, changeFrequency: "weekly", priority: 0.8 },
//     ...categories.map((c) => ({
//       url: `${SITE_URL}/blog/category/${c.id}`,
//       changeFrequency: "weekly" as const,
//       priority: 0.5,
//     })),
//     ...posts.map((p) => ({
//       url: `${SITE_URL}/blog/${p.slug}`,
//       lastModified: p.updated ?? p.date,
//       changeFrequency: "monthly" as const,
//       priority: 0.7,
//     })),
//   ];
// }
