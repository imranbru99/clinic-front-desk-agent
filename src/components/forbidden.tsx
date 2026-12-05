export function Forbidden({ action }: { action: string }) {
  return (
    <section className="card card-pad">
      <h1 className="serif" style={{ fontSize: "2rem", marginTop: 0 }}>
        Permission needed
      </h1>
      <p className="fine">Your role does not include {action}. An administrator can change that on the Roles page. Staff cannot be granted role editing or user deletion.</p>
    </section>
  );
}
