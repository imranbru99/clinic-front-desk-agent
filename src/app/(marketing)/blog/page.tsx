import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDay } from "@/lib/time";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes on running a clinic front desk: intake fields, reminders, and what the software will not do.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" } });
  return (
    <article className="wrap section">
      <p className="kicker">Blog</p>
      <h1>Desk notes.</h1>
      <p className="lede">Operations writing for front-desk staff and office managers. These posts do not give medical advice.</p>
      <div className="stack" style={{ marginTop: "1.2rem" }}>
        {posts.map((post) => (
          <article key={post.id} className="card card-pad">
            <p className="fine">{post.publishedAt ? formatDay(post.publishedAt, "America/Chicago") : "Draft"}</p>
            <h2>
              <Link href={`/blog/${post.slug}`}>{post.title}</Link>
            </h2>
            <p>{post.excerpt}</p>
          </article>
        ))}
        {posts.length === 0 ? <p>No posts are published yet.</p> : null}
      </div>
    </article>
  );
}
