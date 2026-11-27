import type { Metadata } from "next";
import BlogIndex from "@/components/BlogIndex";
import { getAllPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog — Dev Neon",
  description:
    "Tech updates, practical guides and case studies on SaaS, web apps, mobile and AI from the Dev Neon team.",
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
};

export default function BlogPage() {
  const posts = getAllPosts().map(({ html: _html, ...meta }) => meta);
  return (
    <BlogIndex
      posts={posts}
      heading="Insights, guides & tech updates."
      intro="What's changing in software and AI, practical advice for founders, and behind-the-scenes looks at what we build."
    />
  );
}
