# Medical Clinic Front-Desk Agent

Scheduling and intake for a clinic front desk. Patients request a slot and complete a checklist. Staff confirm, reschedule, or mark arrived and no-show.

This app does not diagnose, prescribe, or recommend treatment. Allergy and medication notes are stored as written.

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
