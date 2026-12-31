# Database design

PostgreSQL is the source of truth. Drizzle schema files live in `src/db/schema`. Use UUIDs for business entities, `created_at`/`updated_at` timestamps, foreign keys, explicit indexes, and database constraints for invariants.

## Core tables

`users`, `login_attempts`, `employees`, `departments`, `roles`, `permissions`, `employee_roles`, `shifts`, `attendance`, `attendance_events`, `office_networks`, `shift_swaps`, `communication_channels`, `channel_members`, `messages`, `message_attachments`, `message_reactions`, `announcements`, `announcement_acknowledgements`, `projects`, `project_members`, `tasks`, `task_comments`, `onboarding`, `onboarding_tasks`, `employee_documents`, `report_templates`, `department_reports`, `report_approvals`, `knowledge_base`, `leave_requests`, `holidays`, `helpdesk_tickets`, `assets`, `notifications`, and `audit_logs`.

## Rules

- Passwords are managed by Auth.js; never store plaintext passwords.
- Messages remain durable in PostgreSQL; channel membership has effective access dates so authorized new members can search permitted history.
- A conversation between two people is a channel of type `direct`. Its unique `direct_key` holds both user ids, so a pair can only have one.
- Every read of a task goes through `findTasks` in `src/server/tasks.js`, which limits project tasks to the project's members and other tasks to their owner.
- A subtask is a task with a `parent_id`. It belongs to the same project as its parent, cannot have subtasks of its own, and is deleted with its parent. A task cannot be finished while a subtask is open.
- A repeating task holds its rhythm in `repeat` and always has a due date. Finishing it adds the next one, with its subtasks, and clears `repeat` on the finished one in the same transaction, so it can only be added once. No scheduled job is involved. `repeat_day` keeps the day of the month a monthly task started on, so the 31st returns after a shorter month.
- Files are private S3 objects referenced by metadata rows and served through short-lived authorized URLs.
- Report templates are versioned JSON schemas; submissions store the template version used, preventing historical reports from changing when templates evolve.
- Patient-identifiable data is out of scope for this workforce platform.

## Migrations

Run `npm run db:generate`, review the SQL, then `npm run db:migrate`. Commit the generated `meta` folder with the SQL; migrations cannot run without it. The migrate and seed commands read `.env.local`, then `.env`; variables already set in the shell take priority. The initial reviewed migration is in `src/db/migrations/0000_solis_foundation.sql`. Administrator provisioning requires explicit `SOLIS_ADMIN_*` environment variables and hashes the password before insertion.
