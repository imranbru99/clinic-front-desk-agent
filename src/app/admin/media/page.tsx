import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { deleteMediaAction } from "@/server/media-actions";

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ error?: string; uploaded?: string }> }) {
  const user = await requireDesk();
  if (!hasPermission(user, "media.manage")) return <Forbidden action="managing files" />;
  const query = await searchParams;
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 40 });
  const error =
    query.error === "type"
      ? "Upload a PNG, JPEG, WEBP, GIF, or PDF under 2 MB. The file contents are checked."
      : query.error
        ? "Upload failed."
        : "";
  return (
    <>
      <header className="page-intro">
        <h1>Media</h1>
        <p>Site files only. Do not upload insurance cards, clinical photos, or other medical images.</p>
      </header>
      {error ? <p className="alert alert-danger">{error}</p> : null}
      {query.uploaded ? <p className="alert alert-ok">File stored.</p> : null}
      <form className="card card-pad form-grid" action="/api/media" method="post" encType="multipart/form-data">
        <label className="field">
          File
          <input className="input" type="file" name="file" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf" required />
        </label>
        <button className="btn btn-primary" type="submit">
          Upload
        </button>
      </form>
      <div className="stack" style={{ marginTop: "1rem" }}>
        {assets.map((asset) => (
          <article key={asset.id} className="card card-pad visit-line">
            <div>
              <a href={asset.url}>{asset.filename}</a>
              <p className="fine">
                {asset.mimeType} · {asset.size} bytes
              </p>
            </div>
            <ActionForm action={deleteMediaAction} submitLabel="Remove" submitClassName="btn btn-small btn-danger">
              <input type="hidden" name="id" value={asset.id} />
            </ActionForm>
          </article>
        ))}
      </div>
    </>
  );
}
