import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { PostForm } from "@/components/post-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { deletePostAction, savePostAction } from "@/server/content-actions";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireDesk();
  if (!hasPermission(user, "blog.manage")) return <Forbidden action="editing the blog" />;
  const { id } = await params;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();
  return (
    <>
      <header className="page-intro">
        <h1>Edit post</h1>
      </header>
      <PostForm action={savePostAction} post={post} />
      <div style={{ marginTop: "1rem" }}>
        <ActionForm action={deletePostAction} submitLabel="Delete post" submitClassName="btn btn-danger" confirmMessage="Delete this post?">
          <input type="hidden" name="id" value={post.id} />
        </ActionForm>
      </div>
    </>
  );
}
