import Link from "next/link";
import TagLabel from "@/components/TagLabel";
import Reveal from "@/components/Reveal";
import PostCard from "@/components/PostCard";
import { categories, type CategoryId, type PostMeta } from "@/lib/blog";

type Props = {
  posts: PostMeta[];
  active?: CategoryId;
  heading: string;
  intro: string;
};

export default function BlogIndex({ posts, active, heading, intro }: Props) {
  const tabs: { id?: CategoryId; label: string; href: string }[] = [
    { label: "All posts", href: "/blog" },
    ...categories.map((c) => ({ id: c.id, label: c.label, href: `/blog/category/${c.id}` })),
  ];

  return (
    <section className="max-w-wrap mx-auto px-6 pt-20 pb-24">
      <Reveal>
        <TagLabel>blog</TagLabel>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold max-w-[20ch] leading-[1.1] mb-6">
          {heading}
        </h1>
        <p className="text-lg text-soft max-w-[56ch] leading-relaxed mb-10">{intro}</p>

        <nav aria-label="Blog categories" className="flex flex-wrap gap-2 mb-12">
          {tabs.map((t) => {
            const on = t.id === active;
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={`text-sm px-4 py-2 rounded-full border transition-colors ${
                  on
                    ? "bg-green text-paper border-green"
                    : "hairline bg-white/70 text-soft hover:border-green hover:text-green"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
      </Reveal>

      {posts.length === 0 ? (
        <p className="text-soft">No posts here yet — check back soon.</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((p, i) => (
            <Reveal key={p.slug} delay={i * 60}>
              <PostCard post={p} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
