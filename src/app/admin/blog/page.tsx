import Link from "next/link";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export default async function AdminBlogPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "blog.manage")) return <Forbidden action="editing the blog" />;
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <>
      <header className="page-intro">
        <h1>Blog</h1>
        <p>Posts are about desk operations. Do not publish diagnosis or treatment advice.</p>
      </header>
      <p>
        <Link className="btn btn-primary" href="/admin/blog/new">
          New post
        </Link>
      </p>
      <div className="stack" style={{ marginTop: "1rem" }}>
        {posts.map((post) => (
          <article key={post.id} className="card card-pad">
            <h2>
              <Link href={`/admin/blog/${post.id}`}>{post.title}</Link>
            </h2>
            <p className="fine">{post.published ? "Published" : "Draft"} · /blog/{post.slug}</p>
          </article>
        ))}
      </div>
    </>
  );
}
