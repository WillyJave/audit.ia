# Tasks

## Task List

- [x] 1. Create Supabase schema migration
  - [x] 1.1 Write schema.sql with respondents table (id, name, role, session_id UNIQUE, created_at)
  - [x] 1.2 Write responses table with all columns and FK constraints (respondent_id → respondents, parent_response_id → responses)
  - [x] 1.3 Add RLS policies: enable RLS on both tables, grant anon INSERT-only, deny SELECT/UPDATE/DELETE for anon role

- [x] 2. Scaffold index.html structure
  - [x] 2.1 Create index.html with DOCTYPE, meta viewport, title, and root div
  - [x] 2.2 Add CDN script tag for @supabase/supabase-js@2 (jsdelivr, pinned version)
  - [x] 2.3 Define CONFIG object (supabaseUrl, supabaseKey placeholders, model, maxFollowupsPerQuestion=2)
  - [x] 2.4 Define SessionState object (sessionId via crypto.randomUUID(), respondentId, respondentName, answers array)

- [x] 3. Implement CSS styles
  - [x] 3.1 Add full-screen layout styles (body, html 100vh, overflow hidden)
  - [x] 3.2 Add animated orb background using GPU-accelerated CSS keyframe animations
  - [x] 3.3 Add screen transition styles (slide-up and fade-in animations)
  - [x] 3.4 Add progress bar styles
  - [x] 3.5 Add category badge styles for all 6 categories (PROCESO, HERRAMIENTAS, FRICCIONES, DATOS, IMPACTO, ADOPCIÓN IA)
  - [x] 3.6 Add question card, textarea, and button styles
  - [x] 3.7 Add follow-up display styles (read-only original answer, ↳ follow-up prompt)
  - [x] 3.8 Add toast notification styles
  - [x] 3.9 Add end screen styles (animated checkmark, summary card)
  - [x] 3.10 Add modal styles for "Ver resumen"
  - [x] 3.11 Add responsive styles for 768px breakpoint (mobile layout)

- [x] 4. Implement Screen Manager
  - [x] 4.1 Implement showScreen(screenId) — hides all screens, shows target screen
  - [x] 4.2 Implement transitionTo(nextScreen, animation) — applies slide-up or fade CSS class then calls showScreen
  - [x] 4.3 Implement updateProgressBar(current, total) — sets progress bar width and "Pregunta N de 12" label text

- [x] 5. Define question data
  - [x] 5.1 Define QUESTIONS array with all 12 questions: id, category, text (in Spanish), predefinedProbe (in Spanish)
  - [x] 5.2 Include 2 PROCESO questions with probes
  - [x] 5.3 Include 1 HERRAMIENTAS question with probe
  - [x] 5.4 Include 3 FRICCIONES questions with probes
  - [x] 5.5 Include 2 DATOS questions with probes
  - [x] 5.6 Include 2 IMPACTO questions with probes
  - [x] 5.7 Include 2 ADOPCIÓN IA questions with probes

- [x] 6. Implement Supabase Client module
  - [x] 6.1 Initialize Supabase client using CONFIG.supabaseUrl and CONFIG.supabaseKey
  - [x] 6.2 Implement insertRespondent(data) — inserts into respondents table, returns respondent_id
  - [x] 6.3 Implement insertResponse(data) — inserts into responses table, returns response_id
  - [x] 6.4 Add retry logic: on failure, wait 1 second and retry once
  - [x] 6.5 On double failure, show toast notification ("No se pudo guardar la respuesta. Continuando...") and resolve without throwing

- [x] 7. Implement toast notification
  - [x] 7.1 Implement showToast(message) — creates toast element, appends to DOM, auto-removes after 4 seconds

- [x] 8. Implement Speech Module
  - [x] 8.1 Implement isAvailable() — returns true if window.speechSynthesis exists
  - [x] 8.2 Implement speak(text) — creates SpeechSynthesisUtterance and calls speechSynthesis.speak()
  - [x] 8.3 Implement stop() — calls speechSynthesis.cancel()
  - [x] 8.4 On question screen render, hide audio button if isAvailable() returns false

- [x] 9. Implement AI Follow-up Module
  - [x] 9.1 Implement evaluate(question, answer) — checks sessionStorage for Anthropic API key
  - [x] 9.2 If API key absent, return { type: 'predefined_probe', text: question.predefinedProbe }
  - [x] 9.3 If API key present, call Claude API (claude-sonnet-4-20250514) with question + answer context via fetch to api.anthropic.com
  - [x] 9.4 Parse Claude response JSON; if valid and answer is insufficient, return { type: 'ai_generated', text: followUpText }
  - [x] 9.5 If Claude response indicates sufficient answer, return { type: 'none' }
  - [x] 9.6 On any fetch error or JSON parse error, catch and return { type: 'predefined_probe', text: question.predefinedProbe }

- [x] 10. Implement Onboarding Screen (Screen 0)
  - [x] 10.1 Render onboarding HTML: name input, role input, optional Anthropic API key input, "Comenzar" button
  - [x] 10.2 On "Comenzar" click: validate name and role are non-empty
  - [x] 10.3 Store Anthropic API key in sessionStorage if provided
  - [x] 10.4 Call insertRespondent({ name, role, session_id: SessionState.sessionId })
  - [x] 10.5 Store returned respondent_id in SessionState.respondentId and name in SessionState.respondentName
  - [x] 10.6 Call transitionTo('question', 'fade') and loadQuestion(0)

- [x] 11. Implement Question Engine
  - [x] 11.1 Implement loadQuestion(index) — renders question screen for QUESTIONS[index], calls updateProgressBar(index+1, 12)
  - [x] 11.2 Render question screen: progress bar, category badge, question text, audio button, textarea, "Continuar" button
  - [x] 11.3 Disable "Continuar" button when textarea is empty; enable when non-empty
  - [x] 11.4 Implement submitAnswer(answer) — inserts response via Supabase_Client, stores in SessionState.answers
  - [x] 11.5 After submitAnswer, make textarea read-only
  - [x] 11.6 Call AI_Followup_Module.evaluate(question, answer) after each main answer submission
  - [x] 11.7 Implement triggerFollowUp(parentResponseId, followupDecision) — renders follow-up prompt below read-only answer
  - [x] 11.8 On follow-up answer submit, call insertResponse with is_followup=true, parent_response_id, followup_type
  - [x] 11.9 Enforce max 2 follow-ups per question via followupCount tracking
  - [x] 11.10 Implement getFollowupCount(questionIndex) — returns current follow-up count for that question
  - [x] 11.11 Implement isComplete() — returns true iff all 12 main questions have a submitted answer
  - [x] 11.12 After all follow-ups resolved, advance to next question or end screen if isComplete()

- [x] 12. Implement End Screen (Screen 13)
  - [x] 12.1 Render end screen: animated checkmark SVG, summary card with respondent name
  - [x] 12.2 Implement "Ver resumen" button — opens modal with all SessionState.answers grouped by category
  - [x] 12.3 Implement modal: scrollable, shows each Q&A pair under category headings, close button
  - [x] 12.4 Implement "Exportar respuestas" button — serializes SessionState.answers to JSON and triggers file download

- [x] 13. Write property-based tests
  - [x] 13.1 Set up fast-check in a test script (inline or separate test file)
  - [x] 13.2 Write property test for Property 1: isComplete() iff all 12 main questions answered (Validates: Requirements 2.6, 2.7)
  - [x] 13.3 Write property test for Property 2: getFollowupCount() never exceeds maxFollowupsPerQuestion (Validates: Requirements 4.5, 4.6)
  - [x] 13.4 Write property test for Property 3: is_followup=true responses always have non-null parent_response_id (Validates: Requirements 4.4, 4.7)
  - [x] 13.5 Write property test for Property 4: no API key always yields predefined_probe without external call (Validates: Requirements 4.2, 5.3)
  - [x] 13.6 Write property test for Property 5: Claude API error always falls back to predefined_probe (Validates: Requirements 5.2)
  - [x] 13.7 Write property test for Property 7: in-memory answers array accumulates all submissions (Validates: Requirements 6.5)
  - [x] 13.8 Write property test for Property 12: Continuar button disabled when textarea empty or whitespace-only (Validates: Requirements 2.4)

- [x] 14. Write README.md
  - [x] 14.1 Document prerequisites (Supabase project, optional Anthropic API key)
  - [x] 14.2 Document schema.sql setup steps (run migration in Supabase SQL editor)
  - [x] 14.3 Document CONFIG values to update in index.html (supabaseUrl, supabaseKey)
  - [x] 14.4 Document optional Anthropic API key entry on onboarding screen
  - [x] 14.5 Document deployment options (file://, Netlify, GitHub Pages)
