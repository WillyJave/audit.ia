# AI Automation Diagnostic App

A full-screen, conversational web app that interviews employees to identify AI and automation opportunities in their daily work. Runs as a single `index.html` file — no build step, no server required. All UI is in Spanish, targeting a Latin American enterprise audience.

Responses are persisted to Supabase in real time. Optionally, an Anthropic API key enables Claude-powered follow-up questions; without one, the app falls back to predefined probes.

---

## Prerequisites

- A [Supabase](https://supabase.com) project (free tier works)
- Your Supabase **Project URL** and **anon (public) key** — found in Project Settings → API
- (Optional) An [Anthropic API key](https://console.anthropic.com) for AI-generated follow-up questions

---

## Setup

### 1. Run the database migration

1. Open your Supabase project dashboard
2. Go to **SQL Editor**
3. Paste the contents of `schema.sql` and click **Run**

This creates the `respondents` and `responses` tables with all constraints and RLS policies (anon role: INSERT only, no SELECT/UPDATE/DELETE).

### 2. Update CONFIG in index.html

Open `index.html` and find the `CONFIG` object near the top of the `<script>` block:

```js
const CONFIG = {
  supabaseUrl: 'YOUR_SUPABASE_URL',
  supabaseKey: 'YOUR_SUPABASE_ANON_KEY',
  // ...
};
```

Replace the two placeholder strings with your actual values from Supabase → Project Settings → API:

- `supabaseUrl` — e.g. `https://xyzxyz.supabase.co`
- `supabaseKey` — the **anon / public** key (safe to expose client-side; RLS enforces access control)

---

## Optional: AI Follow-up Questions

The app supports Claude-powered follow-up questions via the Anthropic API. This is entirely optional — the app works without it.

To enable AI follow-ups:

1. Obtain an API key from [console.anthropic.com](https://console.anthropic.com)
2. When the app loads, enter the key in the **optional API key field** on the onboarding screen
3. The key is stored in `sessionStorage` only and cleared when the tab closes — it is never persisted to Supabase or localStorage

Without an API key, the app uses a predefined follow-up probe for each question.

---

## Running the App

No build step needed. Choose any of the following:

**Local file (quickest)**
```
open index.html
```
Or just double-click `index.html` in your file manager. Works directly from `file://`.

**Netlify**
Drag and drop the project folder (containing `index.html`) onto [app.netlify.com/drop](https://app.netlify.com/drop). Done.

**GitHub Pages**
1. Push the repo to GitHub
2. Go to Settings → Pages → Source: `main` branch, `/ (root)`
3. GitHub will publish the app at `https://<username>.github.io/<repo>/`

---

## Running the Tests

The test suite uses [fast-check](https://fast-check.dev) for property-based testing.

```bash
npm install
node tests.js
```

Tests cover core properties: `isComplete()` logic, follow-up count enforcement, parent response ID integrity, AI fallback behavior, and more.
