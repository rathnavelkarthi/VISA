-- ============================================================
-- Minimal seed — one admin user only.
-- Gate 56 (Hallmark audit): we do NOT seed fake applicants/cases/metrics.
-- Empty DB must read as empty everywhere.
-- ============================================================

insert into users (name, email, role)
values ('System Admin', 'admin@visaflow.local', 'admin')
on conflict (email) do nothing;
