---
created: 2026-06-04T11:09:29.060Z
title: Fix CRM drag and drop mobile view
area: ui
files:
  - src/app/crm/page.tsx
---

## Problem

The previous implementation of drag-and-drop styling added `pointer-events-none` to all cards when dragging started. This inadvertently disabled pointer events on the card currently being dragged, causing the browser to abort the drag operation immediately. Additionally, drag-and-drop is difficult to perform on mobile/touch viewports.

## Solution

1. Adjust the `pointer-events-none` logic so that the dragged card retains pointer events (`draggedLeadId !== lead.id`).
2. Add a mobile-only status dropdown selector to each card, allowing users to easily move leads between columns on mobile without drag-and-drop.
