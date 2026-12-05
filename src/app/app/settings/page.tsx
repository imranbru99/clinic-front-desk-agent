import { ActionForm } from "@/components/action-form";
import { requirePatient } from "@/lib/auth";
import { changePasswordAction, updateProfileAction } from "@/server/account-actions";

const zones = ["America/Chicago", "America/New_York", "America/Denver", "America/Los_Angeles", "America/Phoenix", "UTC"];

export default async function PatientSettingsPage() {
  const user = await requirePatient();
  const options = zones.includes(user.timezone) ? zones : [user.timezone, ...zones];
  return (
    <>
      <header className="page-intro">
        <h1>Profile</h1>
        <p>Your name and phone are for the front desk. Visit times are still shown in the clinic timezone.</p>
      </header>
      <div className="split">
        <ActionForm action={updateProfileAction} className="card card-pad form-grid" submitLabel="Save profile">
          <label className="field">
            Name
            <input className="input" name="name" defaultValue={user.name} required />
          </label>
          <label className="field">
            Email
            <input className="input" name="email" type="email" defaultValue={user.email} required />
          </label>
          <label className="field">
            Phone
            <input className="input" name="phone" defaultValue={user.phone} autoComplete="tel" />
          </label>
          <label className="field">
            Your timezone
            <select className="select" name="timezone" defaultValue={user.timezone}>
              {options.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
          </label>
        </ActionForm>
        <ActionForm action={changePasswordAction} className="card card-pad form-grid" submitLabel="Change password">
          <label className="field">
            Current password
            <input className="input" name="current" type="password" required autoComplete="current-password" />
          </label>
          <label className="field">
            New password
            <input className="input" name="password" type="password" required autoComplete="new-password" />
          </label>
          <label className="field">
            Confirm new password
            <input className="input" name="confirm" type="password" required autoComplete="new-password" />
          </label>
        </ActionForm>
      </div>
    </>
  );
}
