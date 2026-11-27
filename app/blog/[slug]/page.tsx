import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "@/components/Reveal";
import PostCard from "@/components/PostCard";
import { categoryLabel, formatDate, getAllPosts, getPost } from "@/lib/blog";
import { SITE_URL } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const post = getPost(params.slug);
  if (!post) return {};
  return {
    title: `${post.title} — Dev Neon`,
    description: post.description,
    keywords: post.tags,
    authors: [{ name: post.author }],
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url: `/blog/${post.slug}`,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      tags: post.tags,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  };
}

export default function PostPage({ params }: { params: { slug: string } }) {
  const post = getPost(params.slug);
  if (!post) notFound();

  const related = getAllPosts()
    .filter((p) => p.slug !== post.slug)
    .sort((a, b) => Number(b.category === post.category) - Number(a.category === post.category))
    .slice(0, 3)
    .map(({ html: _html, ...meta }) => meta);

  const url = `${SITE_URL}/blog/${post.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": post.category === "tech-updates" ? "NewsArticle" : "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    keywords: post.tags.join(", "),
    articleSection: categoryLabel(post.category),
    mainEntityOfPage: url,
    url,
    image: `${SITE_URL}/opengraph-image`,
    author: { "@type": "Organization", name: post.author, url: SITE_URL },
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
      { "@type": "ListItem", position: 3, name: post.title, item: url },
    ],
  };

  return (
    <article className="max-w-wrap mx-auto px-6 pt-20 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, breadcrumbs]) }}
      />

      <div className="max-w-[72ch] mx-auto">
        <Reveal>
          <Link
            href="/blog"
            className="text-sm text-soft hover:text-green mb-8 inline-flex items-center gap-1 group"
          >
            <span className="transition-transform group-hover:-translate-x-1">←</span> All posts
          </Link>

          <div className="flex flex-wrap items-center gap-3 mb-5 text-xs font-mono text-soft">
            <Link
              href={`/blog/category/${post.category}`}
              className={`px-2 py-0.5 rounded border ${
                post.category === "tech-updates"
                  ? "text-rust border-rust/30 bg-rust-soft"
                  : "text-green border-green/30 bg-green-soft"
              }`}
            >
              {categoryLabel(post.category)}
            </Link>
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span>·</span>
            <span>{post.readingMinutes} min read</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.1] mb-5">
            {post.title}
          </h1>
          <p className="text-lg text-soft leading-relaxed mb-4">{post.description}</p>
          <p className="text-sm text-soft mb-10">
            By <span className="text-ink font-medium">{post.author}</span>
            {post.updated && (
              <>
                {" "}· Updated <time dateTime={post.updated}>{formatDate(post.updated)}</time>
              </>
            )}
          </p>
        </Reveal>

        <div className="prose-blog" dangerouslySetInnerHTML={{ __html: post.html }} />

        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-12">
            {post.tags.map((t) => (
              <span key={t} className="text-xs font-mono text-soft bg-panel px-2 py-1 rounded">
                #{t}
              </span>
            ))}
          </div>
        )}

        <div className="mt-14 rounded-xl border hairline bg-green-soft/60 p-8 text-center">
          <p className="font-display text-2xl font-semibold mb-3">Building something?</p>
          <p className="text-soft mb-6 max-w-[44ch] mx-auto">
            Dev Neon designs and builds SaaS, web, mobile and AI products for startups and growing businesses.
          </p>
          <Link
            href="/contact"
            className="inline-block bg-green text-paper px-7 py-3.5 rounded-md text-sm font-medium hover:bg-green-deep transition-all hover:shadow-lift hover:-translate-y-0.5"
          >
            Start a project
          </Link>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t hairline">
          <h2 className="font-display text-2xl font-semibold mb-6">Keep reading</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((p) => (
              <PostCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
