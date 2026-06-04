-- ============================================================
-- VisaFlow AI VCMS — initial schema
-- Mirrors the type contracts in src/lib/db.ts. 17 tables, 15 enums.
-- Permissive RLS: authenticated has full CRUD; anon read-only on lookups.
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- enums --------------------------------------------------
create type user_role            as enum ('admin', 'visa_officer', 'document_reviewer');
create type lead_status          as enum ('New Lead', 'Contacted', 'Interested', 'Documents Pending', 'Processing', 'Approved', 'Rejected');
create type marital_status_enum  as enum ('Single', 'Married', 'Divorced', 'Widowed');
create type occupation_enum      as enum ('Salaried', 'Self-Employed', 'Student', 'Unemployed', 'Retired');
create type travel_history_enum  as enum ('None', '1-2 Countries', '3+ Countries');
create type visa_case_status     as enum ('Documentation Pending', 'Under Review', 'Ready for Submission', 'Submitted', 'Approved', 'Rejected', 'Closed');
create type checklist_status     as enum ('Missing', 'Uploaded', 'Under Review', 'Approved', 'Rejected');
create type yes_no               as enum ('Yes', 'No');
create type ocr_status_enum      as enum ('pending', 'processing', 'completed', 'failed');
create type review_status_enum   as enum ('pending', 'under_review', 'approved', 'rejected');
create type travel_status_enum   as enum ('Active', 'Completed', 'Rejected', 'Overstay');
create type severity_enum        as enum ('low', 'medium', 'high');
create type cover_letter_type    as enum ('tourist', 'business', 'invitation');
create type appointment_type     as enum ('vfs', 'biometrics', 'interview');
create type appointment_status   as enum ('scheduled', 'attended', 'missed');

-- ---------- updated_at trigger -------------------------------------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ---------- users --------------------------------------------------
create table users (
  id          uuid primary key default gen_random_uuid(),
  auth_id     uuid unique,
  name        text not null,
  email       text unique not null,
  role        user_role not null default 'visa_officer',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger users_updated_at before update on users for each row execute function set_updated_at();

-- ---------- applicants ---------------------------------------------
create table applicants (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  passport_number       text not null,
  dob                   date not null,
  nationality           text not null,
  phone                 text not null,
  email                 text not null,
  address               text not null,
  lead_status           lead_status not null default 'New Lead',
  age                   int,
  marital_status        marital_status_enum,
  occupation            occupation_enum,
  monthly_income        numeric(12, 2),
  travel_history_count  travel_history_enum,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index applicants_lead_status_idx on applicants (lead_status);
create index applicants_created_at_idx  on applicants (created_at desc);
create trigger applicants_updated_at before update on applicants for each row execute function set_updated_at();

-- ---------- visa_cases ---------------------------------------------
create table visa_cases (
  id                   uuid primary key default gen_random_uuid(),
  applicant_id         uuid not null references applicants(id) on delete cascade,
  country              text not null,
  visa_type            text not null,
  status               visa_case_status not null default 'Documentation Pending',
  assigned_user        uuid references users(id) on delete set null,
  travel_date          date,
  fee_amount           numeric(12, 2),
  revenue_recognized   boolean default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index visa_cases_applicant_idx on visa_cases (applicant_id);
create index visa_cases_status_idx    on visa_cases (status);
create index visa_cases_created_idx   on visa_cases (created_at desc);
create trigger visa_cases_updated_at before update on visa_cases for each row execute function set_updated_at();

-- ---------- checklist_items ----------------------------------------
create table checklist_items (
  id                       uuid primary key default gen_random_uuid(),
  case_id                  uuid not null references visa_cases(id) on delete cascade,
  document_name            text not null,
  status                   checklist_status not null default 'Missing',
  verified_by              uuid references users(id) on delete set null,
  verified_at              timestamptz,
  country                  text not null,
  visa_type                text not null,
  mandatory                yes_no not null default 'No',
  conditional_requirement  text default '',
  template_available       yes_no not null default 'No',
  document_format          text default 'PDF',
  verification_required    yes_no not null default 'No',
  validity_period          text default '',
  embassy_notes            text default '',
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
create index checklist_case_idx on checklist_items (case_id);
create trigger checklist_updated_at before update on checklist_items for each row execute function set_updated_at();

-- ---------- documents ----------------------------------------------
create table documents (
  id              uuid primary key default gen_random_uuid(),
  case_id         uuid not null references visa_cases(id) on delete cascade,
  document_type   text not null,
  file_url        text not null,
  storage_path    text,
  file_size_bytes bigint,
  mime_type       text,
  ocr_status      ocr_status_enum not null default 'pending',
  review_status   review_status_enum not null default 'pending',
  uploaded_at     timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index documents_case_idx          on documents (case_id);
create index documents_review_status_idx on documents (review_status);
create trigger documents_updated_at before update on documents for each row execute function set_updated_at();

-- ---------- ocr_extractions ----------------------------------------
create table ocr_extractions (
  id                uuid primary key default gen_random_uuid(),
  document_id       uuid not null references documents(id) on delete cascade,
  field_name        text not null,
  field_value       text not null,
  confidence_score  numeric(5, 2) not null check (confidence_score >= 0 and confidence_score <= 100),
  created_at        timestamptz not null default now()
);
create index ocr_extractions_doc_idx on ocr_extractions (document_id);

-- ---------- ocr_corrections ----------------------------------------
create table ocr_corrections (
  id              uuid primary key default gen_random_uuid(),
  extraction_id   uuid not null references ocr_extractions(id) on delete cascade,
  original_value  text not null,
  corrected_value text not null,
  corrected_by    uuid references users(id) on delete set null,
  corrected_at    timestamptz not null default now()
);
create index ocr_corrections_extraction_idx on ocr_corrections (extraction_id);

-- ---------- case_notes ---------------------------------------------
create table case_notes (
  id         uuid primary key default gen_random_uuid(),
  case_id    uuid not null references visa_cases(id) on delete cascade,
  note       text not null,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index case_notes_case_idx on case_notes (case_id);

-- ---------- audit_logs ---------------------------------------------
create table audit_logs (
  id           uuid primary key default gen_random_uuid(),
  case_id      uuid references visa_cases(id) on delete cascade,
  event_type   text not null,
  description  text not null,
  performed_by text,
  created_at   timestamptz not null default now()
);
create index audit_logs_case_idx    on audit_logs (case_id);
create index audit_logs_created_idx on audit_logs (created_at desc);

-- ---------- travel_records -----------------------------------------
create table travel_records (
  id               uuid primary key default gen_random_uuid(),
  applicant_id     uuid not null references applicants(id) on delete cascade,
  country          text not null,
  entry_date       date not null,
  exit_date        date not null,
  visa_type        text not null,
  status           travel_status_enum not null default 'Active',
  rejection_reason text,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index travel_applicant_idx on travel_records (applicant_id);
create trigger travel_updated_at before update on travel_records for each row execute function set_updated_at();

-- ---------- refusal_analyses ---------------------------------------
create table refusal_analyses (
  id                uuid primary key default gen_random_uuid(),
  case_id           uuid not null references visa_cases(id) on delete cascade,
  applicant_id      uuid not null references applicants(id) on delete cascade,
  file_url          text not null,
  raw_text          text not null,
  parsed_grounds    text[] not null default '{}',
  corrective_steps  text[] not null default '{}',
  severity          severity_enum not null default 'medium',
  analyzed_at       timestamptz not null default now()
);
create index refusal_case_idx on refusal_analyses (case_id);

-- ---------- cover_letters ------------------------------------------
create table cover_letters (
  id            uuid primary key default gen_random_uuid(),
  case_id       uuid not null references visa_cases(id) on delete cascade,
  type          cover_letter_type not null,
  body_md       text not null,
  generated_at  timestamptz not null default now()
);
create index cover_letters_case_idx on cover_letters (case_id);

-- ---------- interview_preps ----------------------------------------
create table interview_preps (
  id           uuid primary key default gen_random_uuid(),
  case_id      uuid not null references visa_cases(id) on delete cascade,
  country      text not null,
  visa_type    text not null,
  questions    jsonb not null,
  generated_at timestamptz not null default now()
);
create index interview_preps_case_idx on interview_preps (case_id);

-- ---------- agents -------------------------------------------------
create table agents (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  city            text not null,
  commission_rate numeric(4, 3) not null check (commission_rate >= 0 and commission_rate <= 1),
  contact         text not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index agents_city_idx on agents (city);
create trigger agents_updated_at before update on agents for each row execute function set_updated_at();

-- ---------- referrals ----------------------------------------------
create table referrals (
  id                 uuid primary key default gen_random_uuid(),
  agent_id           uuid not null references agents(id) on delete cascade,
  applicant_id       uuid references applicants(id) on delete set null,
  case_id            uuid references visa_cases(id) on delete set null,
  commission_amount  numeric(12, 2) not null,
  paid               boolean not null default false,
  referred_at        timestamptz not null default now()
);
create index referrals_agent_idx on referrals (agent_id);
create index referrals_case_idx  on referrals (case_id);

-- ---------- appointments -------------------------------------------
create table appointments (
  id            uuid primary key default gen_random_uuid(),
  case_id       uuid not null references visa_cases(id) on delete cascade,
  type          appointment_type not null,
  scheduled_at  timestamptz not null,
  location      text not null,
  status        appointment_status not null default 'scheduled',
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index appointments_case_idx      on appointments (case_id);
create index appointments_scheduled_idx on appointments (scheduled_at);
create trigger appointments_updated_at before update on appointments for each row execute function set_updated_at();

-- ---------- whatsapp_messages --------------------------------------
create table whatsapp_messages (
  id               uuid primary key default gen_random_uuid(),
  case_id          uuid not null references visa_cases(id) on delete cascade,
  applicant_phone  text not null,
  template_id      text not null,
  body             text not null,
  sent_at          timestamptz not null default now(),
  simulated        boolean not null default true
);
create index whatsapp_messages_case_idx on whatsapp_messages (case_id);
create index whatsapp_messages_sent_idx on whatsapp_messages (sent_at desc);

-- ============================================================
-- RLS — permissive policy (authenticated full CRUD, anon read-only)
-- ============================================================

do $$
declare t text;
begin
  for t in
    select unnest(array[
      'users', 'applicants', 'visa_cases', 'checklist_items',
      'documents', 'ocr_extractions', 'ocr_corrections', 'case_notes',
      'audit_logs', 'travel_records', 'refusal_analyses', 'cover_letters',
      'interview_preps', 'agents', 'referrals', 'appointments', 'whatsapp_messages'
    ])
  loop
    execute format('alter table %I enable row level security', t);
    execute format($P$
      create policy "authenticated full access" on %I
        for all to authenticated using (true) with check (true)
    $P$, t);
    execute format($P$
      create policy "anon read" on %I
        for select to anon using (true)
    $P$, t);
  end loop;
end$$;
