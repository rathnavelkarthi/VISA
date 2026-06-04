# Phase 4 Plan: OCR Canvas Overlays

This phase establishes the interactive, high-fidelity OCR Telemetry Map overlay in the Document Viewer.

## Scope of Work
- Define view mode toggle: RAW DOCUMENT (iframe) vs TELEMETRY MAP (interactive canvas).
- Design responsive layout mockups for Passports, Bank Statements, and Salary Slips in SVG/HTML inside the document preview panel.
- Wire bidirectional click-focus handlers between bounding boxes and sidebar input fields.

## Verification Tasks
- [x] Select checklist item -> switches to telemetry mode.
- [x] Click input fields in sidebar -> highlights matching document overlay box.
- [x] Click overlay box on mockup -> focuses input field in sidebar.
