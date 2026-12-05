import { PostForm } from "@/components/post-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { savePostAction } from "@/server/content-actions";

export default async function NewPostPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "blog.manage")) return <Forbidden action="editing the blog" />;
  return (
    <>
      <header className="page-intro">
        <h1>New post</h1>
        <p>Write about scheduling, intake fields, or desk workflow.</p>
      </header>
      <PostForm action={savePostAction} />
    </>
  );
}
