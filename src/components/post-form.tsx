"use client";

import { ActionForm } from "@/components/action-form";
import type { ActionState } from "@/lib/action-state";

export function PostForm({
  action,
  post,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  post?: { id: string; title: string; slug: string; excerpt: string; content: string; published: boolean };
}) {
  return (
    <ActionForm action={action} className="card card-pad form-grid" submitLabel={post ? "Save post" : "Save post"} pendingLabel="Saving…">
      {post ? <input type="hidden" name="id" value={post.id} /> : null}
      <label className="field">
        Title
        <input className="input" name="title" required defaultValue={post?.title ?? ""} />
      </label>
      <label className="field">
        Slug
        <input className="input" name="slug" defaultValue={post?.slug ?? ""} placeholder="Filled from the title if empty" />
      </label>
      <label className="field">
        Excerpt
        <textarea className="textarea" name="excerpt" required defaultValue={post?.excerpt ?? ""} />
      </label>
      <label className="field">
        Article
        <textarea className="textarea" name="content" required defaultValue={post?.content ?? ""} style={{ minHeight: "16rem" }} />
      </label>
      <label className="check">
        <input type="checkbox" name="published" defaultChecked={post?.published ?? false} />
        Published
      </label>
    </ActionForm>
  );
}
