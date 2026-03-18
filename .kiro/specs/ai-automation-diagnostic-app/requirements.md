# Requirements Document

## Introduction

The AI Automation Diagnostic App is a full-screen, conversational web application that interviews employees to identify AI and automation opportunities in their daily work. It runs as a single `index.html` file (vanilla JS, no build step), persists all responses to Supabase in real time, and optionally uses the Anthropic Claude API to generate intelligent follow-up questions. All UI is in Spanish, targeting a Latin American enterprise audience.

## Glossary

- **App**: The single-file web application (`index.html`)
- **Screen_Manager**: The component controlling screen visibility and animated transitions
- **Question_Engine**: The component driving the 12-question interview flow and follow-up state
- **AI_Followup_Module**: The component deciding whether to generate AI follow-ups, use predefined probes, or skip
- **Supabase_Client**: The component wrapping all Supabase database operations
- **Speech_Module**: The component providing audio playback via the Web Speech API
- **Respondent**: An employee filling out the diagnostic form
- **Session**: A unique interview instance identified by a `session_id`
- **Follow-up**: A secondary question triggered after a main question answer
- **Predefined_Probe**: A hardcoded follow-up question associated with each of the 12 questions
- **Claude**: The Anthropic Claude API used for AI-generated follow-up questions
- **RLS**: Row-Level Security policies enforced by Supabase

---

## Requirements

### Requirement 1: Onboarding Screen

**User Story:** As a respondent, I want to enter my name and role before starting the interview, so that my responses are attributed to me correctly.

#### Acceptance Criteria

1. THE App SHALL display an onboarding screen (Screen 0) as the first screen when loaded
2. WHEN a respondent submits the onboarding form, THE Supabase_Client SHALL insert a record into the `respondents` table with the respondent's name, role, and a cryptographically random `session_id`
3. WHEN the onboarding INSERT succeeds, THE App SHALL store the returned `respondent_id` in memory for use in subsequent response records
4. WHEN a respondent clicks "Comenzar", THE Screen_Manager SHALL transition to Question Screen 1
5. THE App SHALL generate `session_id` using `crypto.randomUUID()` on page load
6. WHERE an Anthropic API key is provided on the onboarding screen, THE App SHALL store it in `sessionStorage` only

---

### Requirement 2: Question Flow

**User Story:** As a respondent, I want to answer 12 structured questions one at a time, so that I can reflect on my work and identify automation opportunities.

#### Acceptance Criteria

1. THE Question_Engine SHALL present exactly 12 questions in sequential order across categories: PROCESO (2), HERRAMIENTAS (1), FRICCIONES (3), DATOS (2), IMPACTO (2), ADOPCIÓN IA (2)
2. WHEN a respondent submits an answer, THE Question_Engine SHALL persist the answer to Supabase before advancing
3. WHEN a respondent submits an answer, THE Supabase_Client SHALL insert a record into the `responses` table with `question_id`, `category`, `question_text`, `answer`, `respondent_id`, and `is_followup=false`
4. WHILE the answer textarea is empty, THE Question_Engine SHALL keep the "Continuar" button disabled
5. WHEN an answer is submitted, THE Question_Engine SHALL make the original answer textarea read-only
6. WHEN all 12 main questions have been answered, THE Question_Engine SHALL return `true` from `isComplete()`
7. IF fewer than 12 main questions have been answered, THEN THE Question_Engine SHALL return `false` from `isComplete()`

---

### Requirement 3: Progress Tracking

**User Story:** As a respondent, I want to see my progress through the interview, so that I know how much is left.

#### Acceptance Criteria

1. THE Screen_Manager SHALL display a progress bar on each question screen
2. WHEN advancing to question N, THE Screen_Manager SHALL update the progress bar to reflect N out of 12
3. THE Screen_Manager SHALL display a "Pregunta N de 12" label on each question screen
4. THE Screen_Manager SHALL display a category badge on each question screen indicating the current question's category

---

### Requirement 4: Follow-up Questions

**User Story:** As an interviewer, I want the app to ask follow-up questions when answers are insufficient, so that I can gather richer diagnostic data.

#### Acceptance Criteria

1. WHEN a respondent submits an answer and an Anthropic API key is present, THE AI_Followup_Module SHALL call the Claude API to evaluate answer sufficiency and generate a follow-up question
2. WHEN a respondent submits an answer and no Anthropic API key is present, THE AI_Followup_Module SHALL return the predefined probe for that question
3. WHEN a follow-up is triggered, THE Question_Engine SHALL display the follow-up question below the read-only original answer
4. WHEN a respondent submits a follow-up answer, THE Supabase_Client SHALL insert a record with `is_followup=true`, `parent_response_id` set to the parent response's id, and `followup_type` set to either `'predefined_probe'` or `'ai_generated'`
5. THE Question_Engine SHALL allow at most 2 follow-ups per question
6. WHEN `getFollowupCount()` is called for a question, THE Question_Engine SHALL return a value between 0 and `CONFIG.maxFollowupsPerQuestion` inclusive
7. IF a follow-up response has `is_followup=true`, THEN THE Supabase_Client SHALL ensure `parent_response_id` is non-null

---

### Requirement 5: AI Follow-up Module

**User Story:** As a system operator, I want the AI follow-up module to gracefully handle API failures, so that the interview flow is never blocked.

#### Acceptance Criteria

1. WHEN the Claude API returns a valid response, THE AI_Followup_Module SHALL parse the response and return a `FollowupDecision` of type `ai_generated`
2. WHEN the Claude API returns an error or malformed JSON, THE AI_Followup_Module SHALL silently fall back to the predefined probe and return a `FollowupDecision` of type `predefined_probe`
3. WHEN no Anthropic API key is present in `sessionStorage`, THE AI_Followup_Module SHALL return a `FollowupDecision` of type `predefined_probe` without calling the Claude API
4. THE AI_Followup_Module SHALL use the model `claude-sonnet-4-20250514` when calling the Claude API

---

### Requirement 6: Supabase Persistence

**User Story:** As a system operator, I want all responses persisted to Supabase in real time, so that diagnostic data is captured even if the user closes the browser.

#### Acceptance Criteria

1. THE Supabase_Client SHALL initialize using the Supabase JS SDK loaded from CDN with a pinned version (`@supabase/supabase-js@2`)
2. WHEN a Supabase INSERT fails, THE Supabase_Client SHALL retry the operation once after 1 second
3. IF a Supabase INSERT fails after retry, THEN THE App SHALL display a non-blocking toast notification ("No se pudo guardar la respuesta. Continuando...")
4. IF a Supabase INSERT fails after retry, THEN THE App SHALL continue the interview flow without interruption
5. THE App SHALL maintain an in-memory copy of all responses for export regardless of Supabase availability

---

### Requirement 7: End Screen

**User Story:** As a respondent, I want to see a summary of my answers at the end of the interview, so that I can review what I shared.

#### Acceptance Criteria

1. WHEN all 12 questions are answered, THE Screen_Manager SHALL transition to the end screen (Screen 13)
2. THE App SHALL display an animated checkmark on the end screen
3. THE App SHALL display a summary card on the end screen
4. WHEN a respondent clicks "Ver resumen", THE App SHALL open a scrollable modal showing all Q&A grouped by category
5. WHEN a respondent clicks "Exportar respuestas", THE App SHALL trigger a JSON file download containing all in-memory responses

---

### Requirement 8: Audio Playback

**User Story:** As a respondent, I want to hear questions read aloud, so that I can engage with the interview hands-free.

#### Acceptance Criteria

1. THE Speech_Module SHALL check for `speechSynthesis` availability before use
2. WHEN the audio button is clicked, THE Speech_Module SHALL read the current question text aloud
3. IF `speechSynthesis` is unavailable, THEN THE App SHALL hide or disable the audio button
4. WHEN the audio button is clicked while speech is active, THE Speech_Module SHALL stop the current speech

---

### Requirement 9: Screen Transitions

**User Story:** As a respondent, I want smooth animated transitions between screens, so that the experience feels polished and engaging.

#### Acceptance Criteria

1. WHEN transitioning between screens, THE Screen_Manager SHALL apply a slide-up or fade-in CSS animation
2. THE App SHALL use GPU-accelerated CSS animations for the animated orb background
3. THE Screen_Manager SHALL show only one screen at a time

---

### Requirement 10: Security

**User Story:** As a system operator, I want the app to follow security best practices, so that respondent data is protected.

#### Acceptance Criteria

1. THE App SHALL use the Supabase anon key for all client-side database operations
2. THE Supabase backend SHALL enforce RLS policies that allow the anon role to INSERT only, with no SELECT, UPDATE, or DELETE access
3. THE App SHALL store the Anthropic API key in `sessionStorage` only, never in `localStorage`
4. THE App SHALL generate `session_id` using `crypto.randomUUID()` to ensure cryptographic randomness

---

### Requirement 11: Database Schema

**User Story:** As a system operator, I want a well-defined database schema, so that data is stored consistently and relationships are enforced.

#### Acceptance Criteria

1. THE App SHALL use a `respondents` table with columns: `id` (uuid PK), `name` (text NOT NULL), `role` (text NOT NULL), `session_id` (text UNIQUE NOT NULL), `created_at` (timestamptz DEFAULT now())
2. THE App SHALL use a `responses` table with columns: `id` (uuid PK), `respondent_id` (uuid FK → respondents), `question_id` (integer NOT NULL), `category` (text NOT NULL), `question_text` (text NOT NULL), `answer` (text NOT NULL), `is_followup` (boolean DEFAULT false), `followup_type` (text nullable), `parent_response_id` (uuid FK → responses nullable), `created_at` (timestamptz DEFAULT now())
3. THE App SHALL provide a `schema.sql` migration file that creates both tables with all constraints and RLS policies

---

### Requirement 12: Single-File Deployment

**User Story:** As a developer, I want the app to run from a single HTML file with no build step, so that it can be deployed anywhere without infrastructure.

#### Acceptance Criteria

1. THE App SHALL be implemented as a single `index.html` file using vanilla JavaScript with no build tools
2. THE App SHALL load the Supabase JS SDK from CDN (jsdelivr) with a pinned version
3. THE App SHALL be deployable from `file://`, Netlify, or GitHub Pages without server-side code
4. THE App SHALL include a `README.md` with setup instructions for Supabase configuration and optional Anthropic API key usage

---

### Requirement 13: Mobile Responsiveness

**User Story:** As a respondent on a mobile device, I want the app to display correctly on small screens, so that I can complete the interview from any device.

#### Acceptance Criteria

1. THE App SHALL apply responsive layout adjustments at the 768px breakpoint
2. THE App SHALL render correctly on mobile viewports without horizontal scrolling
