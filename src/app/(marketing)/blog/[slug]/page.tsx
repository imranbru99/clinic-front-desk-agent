import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Disclaimer } from "@/components/disclaimer";
import { prisma } from "@/lib/prisma";
import { formatDay } from "@/lib/time";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || !post.published) return { title: "Post" };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { title: post.title, description: post.excerpt },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || !post.published) notFound();
  return (
    <article className="wrap section prose">
      <p className="kicker">{post.publishedAt ? formatDay(post.publishedAt, "America/Chicago") : "Desk note"}</p>
      <h1>{post.title}</h1>
      <Disclaimer compact />
      {post.content.split(/\n\n+/).map((paragraph) => (
        <p key={paragraph.slice(0, 48)}>{paragraph}</p>
      ))}
    </article>
  );
}
