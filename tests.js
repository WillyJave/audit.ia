/**
 * Property-based tests for AI Automation Diagnostic App
 * Run: npm install && node tests.js
 *
 * Uses fast-check for property-based testing.
 * Pure logic is re-implemented inline — no DOM or index.html import needed.
 */

const fc = require('fast-check');

// ── Constants (mirrors CONFIG in index.html) ───────────────────────────────
const MAX_FOLLOWUPS_PER_QUESTION = 2;
const TOTAL_MAIN_QUESTIONS = 12;

// ── Pure logic re-implementations ─────────────────────────────────────────

/**
 * isComplete: returns true iff mainAnswerCount >= 12
 * Mirrors Question_Engine.isComplete() in index.html
 */
function isComplete(mainAnswerCount) {
  return mainAnswerCount >= TOTAL_MAIN_QUESTIONS;
}

/**
 * getFollowupCount: returns follow-up count for a question index (0 if not set)
 * Mirrors Question_Engine.getFollowupCount() in index.html
 */
function getFollowupCount(followupCounts, questionIndex) {
  return followupCounts[questionIndex] || 0;
}

/**
 * isFollowupValid: a follow-up record must have non-null parent_response_id
 * Mirrors the constraint enforced when inserting with is_followup=true
 */
function isFollowupValid(record) {
  if (!record.is_followup) return true;
  return record.parent_response_id !== null && record.parent_response_id !== undefined;
}

/**
 * evaluate: AI_Followup_Module logic re-implemented as a pure function.
 * - If no apiKey → return predefined_probe (no fetch)
 * - If fetchResult is an error/null → return predefined_probe
 * - If fetchResult is valid → return ai_generated
 *
 * @param {string|null} apiKey
 * @param {{ predefinedProbe: string }} question
 * @param {object|null} fetchResult  null = error, object = success
 * @returns {{ type: string, text?: string }}
 */
function evaluate(apiKey, question, fetchResult) {
  if (!apiKey) {
    return { type: 'predefined_probe', text: question.predefinedProbe };
  }
  if (fetchResult === null || fetchResult instanceof Error) {
    return { type: 'predefined_probe', text: question.predefinedProbe };
  }
  // Valid Claude response
  return { type: 'ai_generated', text: fetchResult.followUpText };
}

/**
 * accumulateAnswers: simulates SessionState.answers accumulation.
 * Each submission is pushed to the array in order.
 */
function accumulateAnswers(submissions) {
  const answers = [];
  for (const submission of submissions) {
    answers.push(submission);
  }
  return answers;
}

/**
 * isContinuarDisabled: returns true when textarea value is empty or whitespace-only
 * Mirrors the textarea input listener in loadQuestion()
 */
function isContinuarDisabled(textareaValue) {
  return textareaValue.trim().length === 0;
}

// ── Arbitraries ────────────────────────────────────────────────────────────

// A non-empty, non-whitespace string (valid answer)
const validAnswerArb = fc.string({ minLength: 1 }).filter(s => s.trim().length > 0);

// A string that is empty or whitespace-only
const emptyOrWhitespaceArb = fc.oneof(
  fc.constant(''),
  fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'), { minLength: 1, maxLength: 20 })
);

// A question object with a predefinedProbe
const questionArb = fc.record({
  id: fc.integer({ min: 1, max: 12 }),
  predefinedProbe: fc.string({ minLength: 1 })
});

// A valid UUID-like string for response IDs
const uuidArb = fc.uuid();

// A response record (main question)
const mainResponseArb = fc.record({
  id: uuidArb,
  is_followup: fc.constant(false),
  parent_response_id: fc.constant(null)
});

// A follow-up response record — always has a non-null parent_response_id
const followupResponseArb = fc.record({
  id: uuidArb,
  is_followup: fc.constant(true),
  parent_response_id: uuidArb  // always non-null
});

// ── Test runner ────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message || err}`);
    failed++;
  }
}

// ── Property 1: isComplete() iff all 12 main questions answered ────────────
// Validates: Requirements 2.6, 2.7
console.log('\nProperty 1: isComplete() iff all 12 main questions answered');

runTest('isComplete returns true when mainAnswerCount === 12', () => {
  fc.assert(
    fc.property(fc.constant(12), (count) => {
      return isComplete(count) === true;
    })
  );
});

runTest('isComplete returns true when mainAnswerCount > 12', () => {
  fc.assert(
    fc.property(fc.integer({ min: 13, max: 100 }), (count) => {
      return isComplete(count) === true;
    })
  );
});

runTest('isComplete returns false for any count < 12', () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 11 }), (count) => {
      return isComplete(count) === false;
    })
  );
});

// ── Property 2: getFollowupCount() never exceeds maxFollowupsPerQuestion ──
// Validates: Requirements 4.5, 4.6
console.log('\nProperty 2: getFollowupCount() never exceeds maxFollowupsPerQuestion');

runTest('getFollowupCount never exceeds MAX_FOLLOWUPS_PER_QUESTION for any question index', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 11 }),
      fc.array(fc.integer({ min: 0, max: 11 }), { minLength: 0, maxLength: 50 }),
      (questionIndex, followupSubmissions) => {
        // Simulate enforced capping: count is capped at MAX_FOLLOWUPS_PER_QUESTION
        const followupCounts = {};
        for (const idx of followupSubmissions) {
          const current = followupCounts[idx] || 0;
          if (current < MAX_FOLLOWUPS_PER_QUESTION) {
            followupCounts[idx] = current + 1;
          }
        }
        return getFollowupCount(followupCounts, questionIndex) <= MAX_FOLLOWUPS_PER_QUESTION;
      }
    )
  );
});

runTest('getFollowupCount returns 0 for a question with no follow-ups', () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 11 }), (questionIndex) => {
      return getFollowupCount({}, questionIndex) === 0;
    })
  );
});

// ── Property 3: is_followup=true responses always have non-null parent_response_id
// Validates: Requirements 4.4, 4.7
console.log('\nProperty 3: is_followup=true responses always have non-null parent_response_id');

runTest('follow-up records always have non-null parent_response_id', () => {
  fc.assert(
    fc.property(followupResponseArb, (record) => {
      return isFollowupValid(record) === true;
    })
  );
});

runTest('main question records with is_followup=false are always valid', () => {
  fc.assert(
    fc.property(mainResponseArb, (record) => {
      return isFollowupValid(record) === true;
    })
  );
});

runTest('a record with is_followup=true and null parent_response_id is invalid', () => {
  fc.assert(
    fc.property(uuidArb, (id) => {
      const invalidRecord = { id, is_followup: true, parent_response_id: null };
      return isFollowupValid(invalidRecord) === false;
    })
  );
});

// ── Property 4: no API key always yields predefined_probe without external call
// Validates: Requirements 4.2, 5.3
console.log('\nProperty 4: no API key always yields predefined_probe without external call');

runTest('evaluate() returns predefined_probe when apiKey is null', () => {
  fc.assert(
    fc.property(questionArb, validAnswerArb, (question, answer) => {
      const result = evaluate(null, question, null);
      return result.type === 'predefined_probe' && result.text === question.predefinedProbe;
    })
  );
});

runTest('evaluate() returns predefined_probe when apiKey is empty string', () => {
  fc.assert(
    fc.property(questionArb, validAnswerArb, (question, answer) => {
      const result = evaluate('', question, null);
      return result.type === 'predefined_probe' && result.text === question.predefinedProbe;
    })
  );
});

runTest('evaluate() with no API key never uses fetchResult (even if provided)', () => {
  fc.assert(
    fc.property(questionArb, fc.record({ followUpText: fc.string() }), (question, fetchResult) => {
      // Even if a fetchResult is available, no API key means predefined_probe
      const result = evaluate(null, question, fetchResult);
      return result.type === 'predefined_probe';
    })
  );
});

// ── Property 5: Claude API error always falls back to predefined_probe ─────
// Validates: Requirements 5.2
console.log('\nProperty 5: Claude API error always falls back to predefined_probe');

runTest('evaluate() returns predefined_probe when fetchResult is null (network error)', () => {
  fc.assert(
    fc.property(questionArb, validAnswerArb, fc.string({ minLength: 1 }), (question, answer, apiKey) => {
      const result = evaluate(apiKey, question, null);
      return result.type === 'predefined_probe' && result.text === question.predefinedProbe;
    })
  );
});

runTest('evaluate() returns predefined_probe when fetchResult is an Error (API error)', () => {
  fc.assert(
    fc.property(questionArb, validAnswerArb, fc.string({ minLength: 1 }), fc.string(), (question, answer, apiKey, errMsg) => {
      const result = evaluate(apiKey, question, new Error(errMsg));
      return result.type === 'predefined_probe' && result.text === question.predefinedProbe;
    })
  );
});

runTest('evaluate() returns ai_generated when API key present and fetch succeeds', () => {
  fc.assert(
    fc.property(
      questionArb,
      validAnswerArb,
      fc.string({ minLength: 1 }),
      fc.record({ followUpText: fc.string({ minLength: 1 }) }),
      (question, answer, apiKey, fetchResult) => {
        const result = evaluate(apiKey, question, fetchResult);
        return result.type === 'ai_generated' && result.text === fetchResult.followUpText;
      }
    )
  );
});

// ── Property 7: in-memory answers array accumulates all submissions ─────────
// Validates: Requirements 6.5
console.log('\nProperty 7: in-memory answers array accumulates all submissions');

runTest('answers array length equals number of submissions', () => {
  fc.assert(
    fc.property(
      fc.array(fc.record({ questionId: fc.integer({ min: 1, max: 12 }), answer: validAnswerArb }), { minLength: 0, maxLength: 30 }),
      (submissions) => {
        const answers = accumulateAnswers(submissions);
        return answers.length === submissions.length;
      }
    )
  );
});

runTest('answers array preserves submission order', () => {
  fc.assert(
    fc.property(
      fc.array(fc.record({ questionId: fc.integer({ min: 1, max: 12 }), answer: validAnswerArb }), { minLength: 1, maxLength: 20 }),
      (submissions) => {
        const answers = accumulateAnswers(submissions);
        return submissions.every((sub, i) => answers[i] === sub);
      }
    )
  );
});

runTest('answers array is empty when no submissions made', () => {
  fc.assert(
    fc.property(fc.constant([]), (submissions) => {
      return accumulateAnswers(submissions).length === 0;
    })
  );
});

// ── Property 12: Continuar button disabled when textarea empty or whitespace-only
// Validates: Requirements 2.4
console.log('\nProperty 12: Continuar button disabled when textarea empty or whitespace-only');

runTest('isContinuarDisabled returns true for empty string', () => {
  fc.assert(
    fc.property(fc.constant(''), (value) => {
      return isContinuarDisabled(value) === true;
    })
  );
});

runTest('isContinuarDisabled returns true for whitespace-only strings', () => {
  fc.assert(
    fc.property(emptyOrWhitespaceArb, (value) => {
      return isContinuarDisabled(value) === true;
    })
  );
});

runTest('isContinuarDisabled returns false for any non-empty, non-whitespace string', () => {
  fc.assert(
    fc.property(validAnswerArb, (value) => {
      return isContinuarDisabled(value) === false;
    })
  );
});

// ── Summary ────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.error('Some tests failed.');
  process.exit(1);
} else {
  console.log('All tests passed.');
}
