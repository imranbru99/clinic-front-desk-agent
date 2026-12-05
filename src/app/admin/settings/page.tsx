import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { getFlags } from "@/lib/settings";
import { saveSettingsAction } from "@/server/content-actions";

export default async function SettingsPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "settings.manage")) return <Forbidden action="editing settings" />;
  const flags = await getFlags();
  return (
    <>
      <header className="page-intro">
        <h1>Settings</h1>
        <p>remindersEnabled controls new reminder rows and whether due reminders can be marked sent.</p>
      </header>
      <ActionForm action={saveSettingsAction} className="card card-pad form-grid" submitLabel="Save settings">
        <label className="check">
          <input type="checkbox" name="remindersEnabled" defaultChecked={flags.remindersEnabled} />
          remindersEnabled — create 24-hour in-app reminders and allow them to send
        </label>
        <label className="field">
          Clinic name
          <input className="input" name="clinicName" defaultValue={flags.clinicName} required />
        </label>
        <label className="field">
          Product name
          <input className="input" name="productName" defaultValue={flags.productName} required />
        </label>
        <label className="field">
          Contact email
          <input className="input" name="supportEmail" type="email" defaultValue={flags.supportEmail} required />
        </label>
        <label className="field">
          Phone
          <input className="input" name="clinicPhone" defaultValue={flags.clinicPhone} />
        </label>
        <label className="field">
          Hours label
          <input className="input" name="clinicHours" defaultValue={flags.clinicHours} />
        </label>
        <label className="field">
          Clinic timezone
          <input className="input" name="clinicTimezone" defaultValue={flags.clinicTimezone} required list="zones" />
          <span className="hint">IANA name. Slot times and the day schedule use this zone.</span>
        </label>
        <datalist id="zones">
          <option value="America/Chicago" />
          <option value="America/New_York" />
          <option value="America/Denver" />
          <option value="America/Los_Angeles" />
          <option value="UTC" />
        </datalist>
      </ActionForm>
    </>
  );
}
