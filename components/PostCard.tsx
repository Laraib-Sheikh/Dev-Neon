import Link from "next/link";
import { categoryLabel, formatDate, type PostMeta } from "@/lib/blog";

export default function PostCard({ post }: { post: PostMeta }) {
  const isUpdate = post.category === "tech-updates";
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex flex-col h-full rounded-xl border hairline bg-white/70 p-6 hover:border-green hover:shadow-lift transition-all hover:-translate-y-0.5"
    >
      <div className="flex items-center gap-2 mb-4">
        <span
          className={`text-[0.7rem] font-mono px-2 py-0.5 rounded border ${
            isUpdate
              ? "text-rust border-rust/30 bg-rust-soft"
              : "text-green border-green/30 bg-green-soft"
          }`}
        >
          {categoryLabel(post.category)}
        </span>
        <span className="text-xs text-soft font-mono">{post.readingMinutes} min read</span>
      </div>
      <h3 className="font-display text-xl font-semibold leading-snug mb-3 group-hover:text-green transition-colors">
        {post.title}
      </h3>
      <p className="text-sm text-soft leading-relaxed mb-6 flex-1">{post.description}</p>
      <div className="flex items-center justify-between text-xs text-soft">
        <time dateTime={post.date}>{formatDate(post.date)}</time>
        <span className="text-green font-medium transition-transform group-hover:translate-x-1">
          Read →
        </span>
      </div>
    </Link>
  );
}
