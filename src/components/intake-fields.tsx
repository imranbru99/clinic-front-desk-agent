import { ActionForm } from "@/components/action-form";
import type { ActionState } from "@/lib/action-state";

export function IntakeFields({
  action,
  appointmentId,
  intake,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  appointmentId: string;
  submitLabel: string;
  intake?: {
    memberIdLast4: string;
    reasonNote: string;
    allergyNote: string;
    medicationNote: string;
    completed: boolean;
  } | null;
}) {
  return (
    <ActionForm action={action} className="form-grid" submitLabel={submitLabel}>
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <label className="field">
        Insurance member ID, last 4 digits
        <input
          className="input"
          name="memberIdLast4"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          pattern="[0-9]{4}"
          defaultValue={intake?.memberIdLast4 ?? ""}
          placeholder="0000"
        />
        <span className="hint">Type only the last four digits. Do not enter the full member ID.</span>
      </label>
      <label className="field">
        Reason for visit
        <textarea className="textarea" name="reasonNote" defaultValue={intake?.reasonNote ?? ""} placeholder="Why you scheduled, in your own words." />
        <span className="hint">The front desk stores this note as you wrote it. The app does not interpret it.</span>
      </label>
      <label className="field">
        Allergies note
        <textarea className="textarea" name="allergyNote" defaultValue={intake?.allergyNote ?? ""} placeholder="Optional. Leave blank if you are not listing any." />
      </label>
      <label className="field">
        Medications note
        <textarea className="textarea" name="medicationNote" defaultValue={intake?.medicationNote ?? ""} placeholder="Optional names you already take. Staff will not change them here." />
      </label>
      <label className="check">
        <input type="checkbox" name="completed" defaultChecked={intake?.completed ?? false} />
        Mark this intake checklist complete
      </label>
    </ActionForm>
  );
}
