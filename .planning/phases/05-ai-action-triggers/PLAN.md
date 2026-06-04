# Phase 5 Plan: AI Action Triggers

This phase implements automated triggers for flagged documents. When a compliance check fails or shows a warning, the system enables the officer to compile a tailored correction request.

## Scope of Work
- Add a "Request Correction" button next to compliance checks that flag warnings or critical states in the AI Analysis tab.
- Build a custom modal styled with M-design aesthetics (sharp zero-border-radius, pure black background, white text, precise sizing) allowing officers to preview and edit tailored notification text (Email and SMS templates).
- Automatically compile request details showing what's wrong (warning details) and how to fix it (resolution rule).
- Wire the send trigger to log a case note and trigger an audit trail event.

## Verification Tasks
- [ ] View Case details -> select AI Analysis tab.
- [ ] Mismatch or stale warning is flagged -> "Request Correction" button is present.
- [ ] Click button -> opens correction request composer modal with pre-filled content.
- [ ] Change/edit template fields and click send -> modal closes, case note is created, and audit log is added.
