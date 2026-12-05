# Medical Clinic Front-Desk Agent

Scheduling and intake for a clinic front desk. Patients request a slot and complete a checklist. Staff confirm, reschedule, or mark arrived and no-show.

This app does not diagnose, prescribe, or recommend treatment. Allergy and medication notes are stored as written.

Website: https://imrandev.bd

## Features

- **Overlap check.** Saving a visit locks that provider row, then rejects any non-cancelled visit that overlaps the new start and end. The same patient cannot hold two overlapping visits either.
- **Visit reasons.** Each reason has a name and a length in minutes. The end time is computed from that length. Staff can retire a reason without erasing old visits.
- **Intake checklist.** Member ID last 4, reason note, allergy note, medication note, and a completed flag. Full member IDs are not a field.
- **Statuses.** Requested, confirmed, arrived, no-show, and cancelled. Cancelling removes a pending reminder and frees the slot.
- **Reminders.** When the remindersEnabled flag is on, a pending in-app reminder is stored for 24 hours before the start, plus a VISIT_REMINDER job. The job runner and a desk button mark due reminders sent and write a notification.
- **Day schedule.** Staff see one clinic day, grouped by provider, in the clinic timezone.
- **Charts.** Appointments by status, including a no-show count, on the desk overview.
- **Permissions.** Roles and permissions live in the database. The STAFF role cannot receive user deletion or role editing.
- **Audit and jobs.** Sign-ins, booking rejections, status changes, and reminder sends are logged. Jobs sit in a Job table and run with npm run jobs.
- **Export.** Staff with export permission can download visits as CSV, including only the last 4 stored for the member ID.

## Setup

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

`npm run db:setup` runs generate, push, and seed together. The database is SQLite at `prisma/dev.db`.

Copy `.env.example` to `.env` if you do not already have one. `JWT_SECRET` must be at least 32 characters.

## Demo logins

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@clinicdesk.test | Admin12345! |
| Staff | staff@clinicdesk.test | Staff12345! |
| Patient | user@clinicdesk.test | User12345! |

Extra seeded patients, same password: jordan.lee@clinicdesk.test and sam.okonkwo@clinicdesk.test. They fill out the week so the day schedule is not a single name.

## Reminders

Booking with `remindersEnabled` on writes a Reminder for 24 hours before the start (`channel` `in-app`, `status` `pending`) and a `VISIT_REMINDER` job.

```bash
npm run jobs
```

The Jobs page can enqueue `VISIT_REMINDER`, run due jobs, or mark due reminders sent. Sent reminders become in-app notifications. Turning the flag off stops new reminders and stops the sender.

## Overlap check

A booking increments `Provider.bookingSeq` inside a transaction, then looks for another non-cancelled visit for that provider whose range overlaps. The same patient cannot hold two overlapping visits either. Cancelled visits do not block the slot. Seed refuses to finish if a deliberate double-book is saved.

## Scripts

- `npm run dev` — Next.js dev server
- `npm run build` — production build
- `npm run jobs` — process due rows in the Job table
- `npm run db:seed` — reset and load the demo clinic
- `npm run lint` — ESLint

## Honest limits

- Reminders are in-app records only. There is no email or SMS provider.
- SQLite has one writer. The overlap check is a real transaction on that file. It is not a multi-server lock.
- One clinic timezone. The Group plan describes a larger package; this build does not run multiple sites.
- No payment checkout. Prices are product copy.
- No password-reset email. An administrator can set a new password.
- No EHR, eligibility check, diagnosis, orders, or prescribing. Those are omitted on purpose.
- Uploads live on local disk under `public/uploads`.
- Public pages do not list who is booked.

## Contact

Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
