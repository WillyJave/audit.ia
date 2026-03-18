# Design Document: AI Automation Diagnostic App

## Overview

A full-screen, Typeform-style conversational web app that interviews employees to identify AI and automation opportunities in their daily work. The app runs entirely in a single `index.html` file (vanilla JS, no build step), persists all responses to Supabase in real time, and optionally uses the Anthropic Claude API to generate intelligent follow-up questions. All UI is in Spanish, targeting a Latin American enterprise audience.

The system has three layers: a static frontend served from any host (file://, Netlify, GitHub Pages), a Supabase backend for persistence and RLS-enforced data access, and an optional Anthropic API integration for AI-driven follow-up generation. No server-side code is required.

## Architecture

```mermaid
graph TD
    subgraph Client ["Browser (index.html)"]
        UI[Screen Manager]
        QE[Question Engine]
        AI[AI Follow-up Module]
        DB[Supabase Client SDK]
        SPEECH[Web Speech API]
    end

    subgraph Supabase ["Supabase (Backend-as-a-Service)"]
        AUTH[Anon Key / RLS]
        PG[(PostgreSQL)]
        REST[PostgREST API]
    end

    subgraph Anthropic ["Anthropic API (Optional)"]
        CLAUDE[Claude claude-sonnet-4-20250514]
    end

    UI --> QE
    QE --> AI
    QE --> DB
    QE --> SPEECH
    AI -->|API key present| CLAUDE
    AI -->|API key absent| QE
    DB --> REST
    REST --> AUTH
    AUTH --> PG
```

## Sequence Diagrams

### Onboarding Flow

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Screen Manager
    participant SB as Supabase

    U->>UI: Fill name + role, click "Comenzar"
    UI->>SB: INSERT respondents (session_id, name, role)
    SB-->>UI: respondent_id (uuid)
    UI->>UI: Store respondent_id in memory
    UI->>UI: Navigate to Question Screen 1
```

### Question + Follow-up Flow

```mermaid
sequenceDiagram
    participant U as User
    participant QE as Question Engine
    participant AI as AI Follow-up Module
    participant SB as Supabase
    participant CL as Claude API

    U->>QE: Submit answer to question N
    QE->>SB: INSERT responses (answer, question_id, category)
    SB-->>QE: response_id (uuid)

    alt API key present
        QE->>CL: Evaluate answer sufficiency + generate follow-up
        CL-->>QE: follow-up question or "sufficient"
    else API key absent
        QE->>QE: Use predefined probe for question N
    end

    alt Follow-up triggered (followup_count < 2)
        QE->>U: Render follow-up question (read-only original, ↳ prompt)
        U->>QE: Submit follow-up answer
        QE->>SB: INSERT responses (is_followup=true, parent_response_id, followup_type)
        SB-->>QE: response_id
    end

    QE->>QE: Advance to question N+1 (or End Screen)
```

### End Screen Flow

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Screen Manager

    UI->>U: Show animated checkmark + summary card
    U->>UI: Click "Ver resumen"
    UI->>U: Open scrollable modal (all Q&A grouped by category)
    U->>UI: Click "Exportar respuestas"
    UI->>U: Download JSON file of all responses
```

## Components and Interfaces

### Screen Manager

**Purpose**: Controls which screen is visible and handles animated transitions between screens.

**Interface**:
```typescript
interface ScreenManager {
  showScreen(screenId: 'onboarding' | 'question' | 'end'): void
  transitionTo(nextScreen: Screen, animation: 'slide-up' | 'fade'): void
  updateProgressBar(current: number, total: number): void
}
```

**Responsibilities**:
- Renders the correct screen based on app state
- Manages slide-up + fade-in CSS transitions
- Updates the top progress bar and "Pregunta X de 12" label

---

### Question Engine

**Purpose**: Drives the 12-question interview flow, manages follow-up state, and coordinates persistence.

**Interface**:
```typescript
interface QuestionEngine {
  loadQuestion(index: number): void
  submitAnswer(answer: string): Promise<void>
  triggerFollowUp(parentResponseId: string): Promise<void>
  getFollowupCount(questionIndex: number): number
  isComplete(): boolean
}
```

**Responsibilities**:
- Iterates through the 12 questions in order
- Tracks follow-up count per question (max 2)
- Disables "Continuar" button when textarea is empty
- Makes original answer read-only once submitted
- Calls AI Follow-up Module and Supabase Client after each submission

---

### AI Follow-up Module

**Purpose**: Decides whether to generate an AI follow-up, use a predefined probe, or skip follow-up entirely.

**Interface**:
```typescript
interface AIFollowupModule {
  evaluate(question: Question, answer: string): Promise<FollowupDecision>
}

type FollowupDecision =
  | { type: 'ai_generated'; text: string }
  | { type: 'predefined_probe'; text: string }
  | { type: 'none' }
```

**Responsibilities**:
- Checks if Anthropic API key is present in sessionStorage
- If present: calls Claude API with question + answer context, parses response
- If absent: returns the predefined probe for that question
- Handles API errors gracefully (falls back to predefined probe on failure)

---

### Supabase Client

**Purpose**: Wraps all database operations with error handling and retry logic.

**Interface**:
```typescript
interface SupabaseClient {
  insertRespondent(data: RespondentInsert): Promise<string>  // returns respondent_id
  insertResponse(data: ResponseInsert): Promise<string>      // returns response_id
}
```

**Responsibilities**:
- Initializes Supabase JS SDK with CONFIG values
- Performs INSERT operations for respondents and responses
- Retries once on failure
- Shows toast warning on error without blocking the user flow

---

### Speech Module

**Purpose**: Provides audio playback of question text via the Web Speech API.

**Interface**:
```typescript
interface SpeechModule {
  speak(text: string): void
  stop(): void
  isAvailable(): boolean
}
```

**Responsibilities**:
- Checks for `speechSynthesis` availability before use
- Reads question text aloud when audio button is clicked
- Silently degrades if Web Speech API is unavailable

---

### Config & Session Store

**Purpose**: Holds runtime configuration and in-memory session state.

```typescript
const CONFIG = {
  supabaseUrl: string,
  supabaseKey: string,       // anon key
  anthropicKey: string,      // loaded from sessionStorage at runtime
  model: 'claude-sonnet-4-20250514',
  maxFollowupsPerQuestion: 2
}

interface SessionState {
  sessionId: string          // crypto.randomUUID(), generated on page load
  respondentId: string       // set after onboarding INSERT
  respondentName: string
  answers: ResponseRecord[]  // in-memory copy for export/summary
}
```

## Data Models

### respondents

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() |
| name | text | NOT NULL |
| role | text | NOT NULL |
| session_id | text | UNIQUE NOT NULL |
| created_at | timestamptz | DEFAULT now() |

---

### responses

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() |
| respondent_id | uuid | REFERENCES respondents(id) ON DELETE CASCADE |
| question_id | integer | NOT NULL (1–12) |
| category | text | NOT NULL |
| question_text | text | NOT NULL |
| answer | text | NOT NULL |
| is_followup | boolean | DEFAULT false |
| followup_type | text | 'predefined_probe' \| 'ai_generated' \| null |
| parent_response_id | uuid | REFERENCES responses(id), null if main question |
| created_at | timestamptz | DEFAULT now() |

**Valid category values**: `PROCESO`, `HERRAMIENTAS`, `FRICCIONES`, `DATOS`, `IMPACTO`, `ADOPCIÓN IA`

---

### Entity Relationship Diagram

```mermaid
erDiagram
    respondents {
        uuid id PK
        text name
        text role
        text session_id UK
        timestamptz created_at
    }

    responses {
        uuid id PK
        uuid respondent_id FK
        integer question_id
        text category
        text question_text
        text answer
        boolean is_followup
        text followup_type
        uuid parent_response_id FK
        timestamptz created_at
    }

    respondents ||--o{ responses : "has"
    responses ||--o{ responses : "parent of"
```

---

### Question Data Model (client-side only)

```typescript
interface Question {
  id: number              // 1–12
  category: Category
  text: string
  predefinedProbe: string // fallback follow-up when no API key
}

type Category =
  | 'PROCESO'
  | 'HERRAMIENTAS'
  | 'FRICCIONES'
  | 'DATOS'
  | 'IMPACTO'
  | 'ADOPCIÓN IA'
```

## Error Handling

### Supabase Unreachable

**Condition**: Network error or Supabase returns 5xx on INSERT  
**Response**: Retry once after 1 second; if still failing, show non-blocking toast ("No se pudo guardar la respuesta. Continuando...")  
**Recovery**: User flow continues uninterrupted; in-memory state is preserved for export

### Anthropic API Error

**Condition**: API key invalid, rate limit hit, or network error on Claude call  
**Response**: Silently fall back to predefined probe for that question  
**Recovery**: No user-visible error; follow-up is still triggered using the predefined probe

### Web Speech API Unavailable

**Condition**: Browser does not support `speechSynthesis`  
**Response**: Audio button is hidden or disabled  
**Recovery**: User continues without audio; no error shown

### JSON Parse Error (Claude Response)

**Condition**: Claude returns malformed JSON or unexpected format  
**Response**: Catch parse error, fall back to predefined probe  
**Recovery**: Same as Anthropic API error path

## Testing Strategy

### Unit Testing Approach

Test each module in isolation:
- Question Engine: verify follow-up count enforcement (max 2), answer submission state transitions, question index advancement
- AI Follow-up Module: verify fallback to predefined probe when API key absent, correct `followup_type` tagging
- Supabase Client: mock Supabase SDK, verify retry logic and toast trigger on failure

### Property-Based Testing Approach

**Property Test Library**: fast-check

Key properties to verify:
- For any sequence of 12 answers, `isComplete()` returns true if and only if all 12 main questions have been answered
- For any question, `getFollowupCount()` never exceeds `CONFIG.maxFollowupsPerQuestion`
- `insertResponse` with `is_followup=true` always has a non-null `parent_response_id`

### Integration Testing Approach

- End-to-end flow: onboarding → 12 questions → end screen, verifying Supabase rows created correctly
- Test with API key present and absent to verify both follow-up paths
- Test on mobile viewport (768px breakpoint) for layout correctness

## Security Considerations

- Supabase anon key is intentionally public (client-side); RLS policies enforce that anon role can only INSERT, never SELECT/UPDATE/DELETE
- SELECT access requires `service_role` key, which is never exposed to the client
- Anthropic API key is stored in `sessionStorage` only (not localStorage), cleared when tab closes
- No authentication required by design — this is a public diagnostic form
- `session_id` is generated client-side via `crypto.randomUUID()` (cryptographically random)

## Performance Considerations

- Single HTML file with no build step keeps initial load minimal
- Supabase JS loaded via CDN with version pin (`@supabase/supabase-js@2`)
- All 12 questions are hardcoded in the JS bundle — no additional network requests for question data
- Claude API calls are only made when an API key is present and only after each answer submission (not on page load)
- Animated orb background uses CSS animations (GPU-accelerated) rather than canvas/JS loops

## Dependencies

| Dependency | Source | Purpose |
|---|---|---|
| @supabase/supabase-js@2 | CDN (jsdelivr) | Database client |
| Anthropic Claude API | REST (api.anthropic.com) | AI follow-up generation (optional) |
| Web Speech API | Browser built-in | Question audio playback (optional) |
| crypto.randomUUID() | Browser built-in | Session ID generation |

No npm packages, no build tools, no server-side runtime required.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: isComplete iff all 12 questions answered

*For any* sequence of answer submissions, `isComplete()` returns `true` if and only if all 12 main questions (non-follow-up) have been answered; for any state with fewer than 12 main answers, `isComplete()` returns `false`.

**Validates: Requirements 2.6, 2.7**

---

### Property 2: Follow-up count never exceeds maximum

*For any* question index and any sequence of follow-up submissions, `getFollowupCount()` never returns a value greater than `CONFIG.maxFollowupsPerQuestion` (2).

**Validates: Requirements 4.5, 4.6**

---

### Property 3: Follow-up responses always have parent_response_id

*For any* response record where `is_followup=true`, the `parent_response_id` field is non-null and references a valid parent response.

**Validates: Requirements 4.4, 4.7**

---

### Property 4: No API key always yields predefined probe

*For any* question and any answer string, when no Anthropic API key is present in `sessionStorage`, `AI_Followup_Module.evaluate()` returns a `FollowupDecision` of type `predefined_probe` without making any external API call.

**Validates: Requirements 4.2, 5.3**

---

### Property 5: AI error always falls back to predefined probe

*For any* question and answer, when the Claude API returns an error response or malformed JSON, `AI_Followup_Module.evaluate()` returns a `FollowupDecision` of type `predefined_probe`.

**Validates: Requirements 5.2**

---

### Property 6: Supabase retry on failure

*For any* INSERT operation that fails on the first attempt, the `Supabase_Client` retries exactly once; if the retry also fails, the app displays a toast notification and continues the interview flow without interruption.

**Validates: Requirements 6.2, 6.3, 6.4**

---

### Property 7: In-memory responses accumulate correctly

*For any* sequence of answer submissions (including follow-ups), the in-memory `answers` array contains exactly all submitted responses in submission order, regardless of Supabase availability.

**Validates: Requirements 6.5**

---

### Property 8: Progress bar reflects current question index

*For any* question index N (1–12), the progress bar value and the "Pregunta N de 12" label both correctly reflect N after transitioning to question screen N.

**Validates: Requirements 3.2, 3.3**

---

### Property 9: Only one screen visible at a time

*For any* app state, exactly one screen (onboarding, question, or end) is visible; all other screens are hidden.

**Validates: Requirements 9.3**

---

### Property 10: Session ID is a valid UUID

*For any* page load, the generated `session_id` matches the UUID v4 format (as produced by `crypto.randomUUID()`).

**Validates: Requirements 1.5, 10.4**

---

### Property 11: Summary modal contains all responses grouped by category

*For any* completed interview with N total responses, the summary modal rendered by "Ver resumen" contains all N responses grouped under their respective category headings.

**Validates: Requirements 7.4**

---

### Property 12: Continuar button disabled when textarea is empty

*For any* question screen state where the answer textarea is empty or contains only whitespace, the "Continuar" button is disabled.

**Validates: Requirements 2.4**
