import { DISCLAIMER, DISCLAIMER_SHORT } from "@/lib/site";

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <p className="disclaimer" role="note">
      <strong>Scheduling only. </strong>
      {compact ? DISCLAIMER_SHORT : DISCLAIMER}
    </p>
  );
}
