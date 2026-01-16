# LeetHelp

LeetHelp is a Chrome extension + web dashboard that provides algorithmic hints, structured guidance, example test cases, and progress tracking for coding platforms like LeetCode.

## Monorepo Structure

- `extension/` — Chrome extension (Manifest V3)
- `web/` — Web dashboard (vanilla HTML + React via CDN, Tailwind via CDN)

## Key Features

- Hint System (Gemini): Structured JSON hints (summary, approach, pseudocode, complexity, tests, pitfalls) with robust parsing and model fallbacks
- Inline Panel: Floating, draggable panel on LeetCode problem pages; minimize/close with persisted state
- Context-Aware Prompts: Extracts title, URL, difficulty, constraints, and description for accuracy
- Progress Tracking: Mark Attempted/Solved per problem; totals and history stored in `chrome.storage.sync`
- Popup: Live totals, export progress to JSON, quick link to dashboard
- Dashboard: Import exported JSON, view stats and recent activity with simple animations

## How It Works (Architecture)

- Content script (`extension/contentScript.js`)
  - Detects LeetCode problem context and builds a strict JSON-schema prompt
  - Sends prompt to background; renders returned JSON into clean sections
  - Provides UI controls: drag, minimize, close; marks Attempted/Solved
- Background service worker (`extension/background.js`)
  - Calls Gemini Generative Language API with model fallback and dynamic discovery (ListModels)
  - Enforces JSON-only output via system preamble; returns structured text
  - Tracks progress by problem and totals in `chrome.storage.sync`
- Popup (`extension/popup.html/js`)
  - Displays Attempted/Solved totals; Export JSON; Open Dashboard URL from Options
- Options (`extension/options.html/js`)
  - Stores Gemini API Key and Dashboard URL in `chrome.storage.sync`
- Web Dashboard (`web/index.html`, `web/app.js`)
  - Import exported JSON; show totals, simple derived metrics, and recent activity (no fake data)

## Setup

1) Prerequisites
- Chrome 119+ (Manifest V3)
- Gemini API key from Google AI Studio (`https://aistudio.google.com/app/apikey`)

2) Load the Extension
- Open Chrome → `chrome://extensions` → enable Developer Mode
- Click “Load unpacked” → select the `extension/` folder

3) Configure Options
- In `chrome://extensions`, click “Details” on LeetHelp → “Extension options”
- Paste your Gemini API key and (optionally) your Dashboard URL → Save

4) Use on LeetCode
- Navigate to `https://leetcode.com/problems/...`
- Panel appears bottom-right → click “↻ Fetch” to get hints
- Use “Mark Attempted” / “Mark Solved” to track progress

## Configuration

- Gemini API Key: stored in `chrome.storage.sync.geminiApiKey`
- Dashboard URL: stored in `chrome.storage.sync.dashboardUrl` (used by popup “Open Dashboard”)
- Panel State: position/minimized/hidden persisted per host

## Storage Schema (chrome.storage.sync)

- `progressByProblem`: {
  - `<problemUrl>`: {
    - `id`: string (problem URL)
    - `title`: string
    - `attempted`: number
    - `solved`: number
    - `lastUpdated`: number (epoch ms)
  - }
- `progressTotals`: {
  - `attempted`: number
  - `solved`: number
- }
- `geminiApiKey`: string
- `dashboardUrl`: string
- `leethelp_panel_state_<host>`: { x: number, y: number, min: boolean, hidden: boolean }

## Hint Pipeline (strict JSON)

- Prompt includes: Title, URL, Difficulty, Constraints, Description
- Strict schema requested: `problemTitle`, `summary`, `approach[]`, `pseudocode`, `complexity{time,space}`, `testCases[]`, `pitfalls[]`
- Content script sanitizes responses (strips ```json fences) and parses JSON safely; falls back to raw text if parsing fails

## Development

- No bundler required to start. Edit files directly in `extension/` and `web/`
- Quick dashboard preview: `npx serve web` (or `python -m http.server` after `cd web`)
- After editing extension files, click “Reload” in `chrome://extensions`

## Deployment

Web (Dashboard)
- Host `web/` on Vercel/Netlify (static). Update “Dashboard URL” in Options to your deployed site

Chrome Web Store (Extension)
- Ensure icons exist: `extension/icons/logo.png` (16/48/128 can reuse this file)
- Manifest V3 includes: `background.service_worker`, `host_permissions` for `leetcode.com` and `generativelanguage.googleapis.com`, and `permissions` for `storage`, `activeTab`, `scripting`
- Replace any dev URLs (e.g., localhost) with production URLs (Options → Dashboard URL)
- `chrome://extensions` → “Pack extension” → select `extension/` → upload `.crx`/ZIP in Partner Dashboard
- Listing: title, descriptions, screenshots, promo image, privacy details

## Troubleshooting

- Panel not visible
  - Refresh the page; confirm URL is `https://leetcode.com/problems/...`
  - Reload extension in `chrome://extensions`
- Missing/invalid API key
  - Set key in Options; if a model returns 404, the service worker auto-discovers available models
- JSON format issues
  - The content script strips backtick code fences and extracts JSON blocks; if still invalid, raw text is shown
- Slow responses/rate limits
  - Avoid rapidly refetching; consider waiting a few seconds between requests

## Privacy & Permissions

- Data stored: attempt/solve counts per problem, totals, panel UI state, API key, dashboard URL
- No code answers are generated or stored; only structured hints are shown
- Permissions:
  - `storage`: persist settings and progress
  - `activeTab`, `scripting`: inject panel UI on matching pages
  - `host_permissions`: `leetcode.com` pages and `generativelanguage.googleapis.com` for Gemini API

## Roadmap

- Multi-platform support (HackerRank/Codeforces) via match patterns
- Richer charts on dashboard (Chart.js) fed from exported progress
- Optional server backend (Supabase/Firebase) for cross-device sync
