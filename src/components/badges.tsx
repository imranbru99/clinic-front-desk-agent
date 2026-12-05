export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "arrived" || status === "sent" || status === "completed"
      ? "ok"
      : status === "confirmed" || status === "running"
        ? "info"
        : status === "no-show" || status === "failed"
          ? "danger"
          : status === "cancelled" || status === "pending"
            ? "warn"
            : "neutral";
  return <span className={`badge badge-${tone}`}>{status}</span>;
}
