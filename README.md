# Awaaz Suraksha

Voice-first hazard reporting for blue-collar construction and factory
workers in India — hands-free, no typing, no app menus. A worker taps one
button, speaks what they see, and a structured, zone-tagged alert reaches
the site safety officer's dashboard in seconds.

## Why this exists

Workers notice hazards constantly — a frayed cable, a leak, a missing
guardrail — but rarely report them: hands are full or gloved, the site is
loud, literacy is often low, and there's fear of being blamed. This
prototype removes every one of those frictions from the reporting step
itself.

## Run it

```bash
docker compose up --build
```

Then open:

- **Worker screen:** http://localhost:3000/
- **Safety officer dashboard:** http://localhost:3000/dashboard.html
- **Interactive presentation / Landing page:** http://localhost:3000/landing.html

No API keys or `.env` file are required to run the full flow. Voice
recognition uses the browser's built-in Web Speech API (Chrome or Edge),
so speak into the worker screen and watch the report land on the
dashboard in real time.

## How the prototype maps to the pitch

| Pitch element | Where it lives |
|---|---|
| One-button, hands-free voice report | `public/index.html` + `public/worker.js` |
| Spoken confirmation, never text-only | `showConfirmation()` in `worker.js` (uses `speechSynthesis`) |
| One short follow-up if zone is missing | `needsZoneFollowUp` flow in `worker.js` / `server.js` |
| Hazard type + severity extraction | `src/hazardExtractor.js` (rule-based now, swappable for an LLM later) |
| Low-confidence → flag, don't guess | `confidence` field returned by `extractHazard` |
| Safety officer live feed, color-coded | `public/dashboard.html` + `dashboard.js` |
| Recurring hazard-zone pattern callout | `recurringZones()` in `src/store.js` |

## What's a stand-in for now

- **Storage** is in-memory (`src/store.js`) — resets on restart. Swapping
  in a real database only touches that one file.
- **Hazard extraction** is keyword-based so the whole app runs with zero
  external API keys. The `LLM_API_KEY` env var is wired up but optional —
  see `.env.example` and `src/hazardExtractor.js` for where an LLM call
  would slot in later.
- **Anonymity/trust messaging** (a dedicated explainer screen for workers)
  is part of the Round-1 design but not yet built in this prototype pass.

## Tech

Plain Express + vanilla JS/HTML/CSS, on purpose — fast to run, easy to
read end-to-end in a 3-minute demo, and nothing to install beyond Docker.
