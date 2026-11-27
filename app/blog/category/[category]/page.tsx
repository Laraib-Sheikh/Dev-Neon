import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogIndex from "@/components/BlogIndex";
import { categories, getAllPosts, type CategoryId } from "@/lib/blog";

const copy: Record<CategoryId, { heading: string; intro: string; description: string }> = {
  "tech-updates": {
    heading: "Tech updates.",
    intro:
      "The latest changes in web, mobile, cloud and AI — explained in plain language, with what they mean for your product.",
    description:
      "Technology updates from Dev Neon: what's new in web, mobile, cloud and AI, and what it means for startups and businesses.",
  },
  guides: {
    heading: "Guides for founders.",
    intro: "Practical, no-jargon advice on planning, building and growing software products.",
    description: "Practical guides from Dev Neon on planning, building and growing SaaS, web and mobile products.",
  },
  "case-studies": {
    heading: "Case studies.",
    intro: "How we approached real projects — the problem, the decisions and the result.",
    description: "Dev Neon case studies: how we design and build SaaS, web, mobile and AI products.",
  },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return categories.map((c) => ({ category: c.id }));
}

export function generateMetadata({ params }: { params: { category: string } }): Metadata {
  const c = categories.find((x) => x.id === params.category);
  if (!c) return {};
  return {
    title: `${c.label} — Dev Neon Blog`,
    description: copy[c.id].description,
    alternates: { canonical: `/blog/category/${c.id}` },
  };
}

export default function CategoryPage({ params }: { params: { category: string } }) {
  const c = categories.find((x) => x.id === params.category);
  if (!c) notFound();
  const posts = getAllPosts()
    .filter((p) => p.category === c.id)
    .map(({ html: _html, ...meta }) => meta);
  return <BlogIndex posts={posts} active={c.id} heading={copy[c.id].heading} intro={copy[c.id].intro} />;
}
