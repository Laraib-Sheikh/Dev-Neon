import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";

// Posts live in /content/blog as Markdown files. The file name is the URL slug:
// content/blog/my-post.md  ->  /blog/my-post
const POSTS_DIR = path.join(process.cwd(), "content", "blog");

export const categories = [
  { id: "tech-updates", label: "Tech Updates" },
  { id: "guides", label: "Guides" },
  { id: "case-studies", label: "Case Studies" },
] as const;

export type CategoryId = (typeof categories)[number]["id"];

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  updated?: string;
  category: CategoryId;
  tags: string[];
  author: string;
  readingMinutes: number;
};

export type Post = PostMeta & { html: string };

export function categoryLabel(id: CategoryId) {
  return categories.find((c) => c.id === id)?.label ?? id;
}

function readPost(file: string): Post {
  const slug = file.replace(/\.md$/, "");
  const raw = fs.readFileSync(path.join(POSTS_DIR, file), "utf8");
  const { data, content } = matter(raw);

  if (!categories.some((c) => c.id === data.category)) {
    throw new Error(`Post "${slug}" has unknown category "${data.category}"`);
  }

  const words = content.trim().split(/\s+/).length;
  return {
    slug,
    title: String(data.title),
    description: String(data.description),
    // gray-matter turns unquoted YAML dates into Date objects.
    date: new Date(data.date).toISOString().slice(0, 10),
    updated: data.updated ? new Date(data.updated).toISOString().slice(0, 10) : undefined,
    category: data.category as CategoryId,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    author: data.author ? String(data.author) : "Dev Neon Team",
    readingMinutes: Math.max(1, Math.round(words / 220)),
    html: marked.parse(content, { async: false }) as string,
  };
}

export function getAllPosts(): Post[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map(readPost)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getPost(slug: string): Post | undefined {
  return getAllPosts().find((p) => p.slug === slug);
}

export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
