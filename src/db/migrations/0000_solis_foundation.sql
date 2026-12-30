CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE,
  description text, active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE,
  name text NOT NULL, password_hash text, image text, active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE REFERENCES users(id),
  employee_number text NOT NULL UNIQUE, department_id uuid REFERENCES departments(id),
  job_title text NOT NULL, supervisor_id uuid, employment_status text NOT NULL DEFAULT 'active',
  phone text, joined_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS employees_department_idx ON employees(department_id);
CREATE INDEX IF NOT EXISTS employees_supervisor_idx ON employees(supervisor_id);
CREATE TABLE IF NOT EXISTS roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE, description text);
CREATE TABLE IF NOT EXISTS permissions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE, description text);
CREATE TABLE IF NOT EXISTS employee_roles (employee_id uuid NOT NULL REFERENCES employees(id), role_id uuid NOT NULL REFERENCES roles(id), PRIMARY KEY (employee_id, role_id));
CREATE TABLE IF NOT EXISTS role_permissions (role_id uuid NOT NULL REFERENCES roles(id), permission_id uuid NOT NULL REFERENCES permissions(id), PRIMARY KEY (role_id, permission_id));
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_user_id uuid REFERENCES users(id), action text NOT NULL,
  entity_type text NOT NULL, entity_id uuid, metadata text, ip_address text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS audit_logs_actor_idx ON audit_logs(actor_user_id);
CREATE TABLE IF NOT EXISTS shifts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, start_time text NOT NULL, end_time text NOT NULL, timezone text NOT NULL DEFAULT 'Africa/Accra', active boolean NOT NULL DEFAULT true);
CREATE TABLE IF NOT EXISTS office_networks (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, ip_address text NOT NULL, active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS attendance (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid NOT NULL REFERENCES employees(id), shift_id uuid REFERENCES shifts(id), work_date text NOT NULL, check_in_at timestamptz, check_out_at timestamptz, status text NOT NULL DEFAULT 'present', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS attendance_employee_date_idx ON attendance(employee_id, work_date);
CREATE TABLE IF NOT EXISTS attendance_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), attendance_id uuid NOT NULL REFERENCES attendance(id), employee_id uuid NOT NULL REFERENCES employees(id), event_type text NOT NULL, occurred_at timestamptz NOT NULL, verified_ip text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS announcements (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, body text NOT NULL, audience text NOT NULL DEFAULT 'company', author_user_id uuid NOT NULL REFERENCES users(id), published_at timestamptz, expires_at timestamptz, pinned boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS announcements_published_idx ON announcements(published_at, expires_at);
CREATE TABLE IF NOT EXISTS announcement_acknowledgements (announcement_id uuid NOT NULL REFERENCES announcements(id), user_id uuid NOT NULL REFERENCES users(id), acknowledged_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (announcement_id, user_id));
CREATE TABLE IF NOT EXISTS communication_channels (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, channel_type text NOT NULL DEFAULT 'group', description text, created_by uuid NOT NULL REFERENCES users(id), archived boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS channel_members (channel_id uuid NOT NULL REFERENCES communication_channels(id), user_id uuid NOT NULL REFERENCES users(id), joined_at timestamptz NOT NULL DEFAULT now(), role text NOT NULL DEFAULT 'member', PRIMARY KEY (channel_id, user_id));
CREATE TABLE IF NOT EXISTS messages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), channel_id uuid NOT NULL REFERENCES communication_channels(id), sender_id uuid NOT NULL REFERENCES users(id), body text NOT NULL, reply_to_id uuid, created_at timestamptz NOT NULL DEFAULT now(), edited_at timestamptz);
CREATE INDEX IF NOT EXISTS messages_channel_time_idx ON messages(channel_id, created_at);
CREATE TABLE IF NOT EXISTS message_reads (message_id uuid NOT NULL REFERENCES messages(id), user_id uuid NOT NULL REFERENCES users(id), read_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (message_id, user_id));
CREATE TABLE IF NOT EXISTS projects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, description text, owner_id uuid NOT NULL REFERENCES users(id), status text NOT NULL DEFAULT 'active', created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS tasks (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid REFERENCES projects(id), title text NOT NULL, description text, assignee_id uuid REFERENCES users(id), priority text NOT NULL DEFAULT 'medium', status text NOT NULL DEFAULT 'todo', due_at timestamptz, created_by uuid NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS tasks_assignee_idx ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS tasks_status_idx ON tasks(status);
CREATE TABLE IF NOT EXISTS task_comments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), task_id uuid NOT NULL REFERENCES tasks(id), author_id uuid NOT NULL REFERENCES users(id), body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS task_comments_task_idx ON task_comments(task_id, created_at);
CREATE TABLE IF NOT EXISTS knowledge_base (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, description text, category text NOT NULL DEFAULT 'general', storage_key text NOT NULL, mime_type text NOT NULL, size_bytes integer NOT NULL, uploaded_by uuid NOT NULL REFERENCES users(id), active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS leave_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid NOT NULL REFERENCES employees(id), leave_type text NOT NULL, start_date text NOT NULL, end_date text NOT NULL, reason text NOT NULL, status text NOT NULL DEFAULT 'pending', reviewed_by uuid REFERENCES users(id), reviewed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS leave_requests_employee_idx ON leave_requests(employee_id, created_at);
CREATE TABLE IF NOT EXISTS helpdesk_tickets (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), requester_id uuid NOT NULL REFERENCES users(id), category text NOT NULL, subject text NOT NULL, description text NOT NULL, priority text NOT NULL DEFAULT 'normal', status text NOT NULL DEFAULT 'open', assigned_to uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS helpdesk_requester_idx ON helpdesk_tickets(requester_id, created_at);
CREATE TABLE IF NOT EXISTS assets (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), asset_tag text NOT NULL UNIQUE, asset_type text NOT NULL, make_model text, serial_number text, status text NOT NULL DEFAULT 'available', assigned_to uuid REFERENCES users(id), issued_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS assets_assignee_idx ON assets(assigned_to);
CREATE TABLE IF NOT EXISTS notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), type text NOT NULL, title text NOT NULL, body text NOT NULL, href text, read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications(user_id, created_at);
CREATE TABLE IF NOT EXISTS report_templates (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, department_id uuid REFERENCES departments(id), version integer NOT NULL DEFAULT 1, schema_json text NOT NULL, active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS report_submissions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), template_id uuid NOT NULL REFERENCES report_templates(id), submitted_by uuid NOT NULL REFERENCES users(id), report_date text NOT NULL, data_json text NOT NULL, status text NOT NULL DEFAULT 'submitted', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS report_submissions_submitter_idx ON report_submissions(submitted_by, report_date);
