-- AI Automation Diagnostic App — Supabase Schema Migration
-- Run this in the Supabase SQL editor to set up the database.

-- ============================================================
-- 1. respondents table
-- ============================================================
CREATE TABLE IF NOT EXISTS respondents (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text        NOT NULL,
  role       text        NOT NULL,
  session_id text        UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- 2. responses table
-- ============================================================
CREATE TABLE IF NOT EXISTS responses (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  respondent_id      uuid        REFERENCES respondents(id) ON DELETE CASCADE,
  question_id        integer     NOT NULL CHECK (question_id BETWEEN 1 AND 12),
  category           text        NOT NULL,
  question_text      text        NOT NULL,
  answer             text        NOT NULL,
  is_followup        boolean     DEFAULT false,
  followup_type      text        CHECK (followup_type IN ('predefined_probe', 'ai_generated') OR followup_type IS NULL),
  parent_response_id uuid        REFERENCES responses(id),
  created_at         timestamptz DEFAULT now()
);

-- ============================================================
-- 3. Row-Level Security
-- ============================================================

-- Enable RLS on both tables
ALTER TABLE respondents ENABLE ROW LEVEL SECURITY;
ALTER TABLE responses   ENABLE ROW LEVEL SECURITY;

-- Grant anon INSERT-only on respondents
CREATE POLICY "anon_insert_respondents"
  ON respondents
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Grant anon INSERT-only on responses
CREATE POLICY "anon_insert_responses"
  ON responses
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Explicitly deny SELECT for anon on respondents
CREATE POLICY "deny_select_respondents"
  ON respondents
  FOR SELECT
  TO anon
  USING (false);

-- Explicitly deny SELECT for anon on responses
CREATE POLICY "deny_select_responses"
  ON responses
  FOR SELECT
  TO anon
  USING (false);

-- Explicitly deny UPDATE for anon on respondents
CREATE POLICY "deny_update_respondents"
  ON respondents
  FOR UPDATE
  TO anon
  USING (false);

-- Explicitly deny UPDATE for anon on responses
CREATE POLICY "deny_update_responses"
  ON responses
  FOR UPDATE
  TO anon
  USING (false);

-- Explicitly deny DELETE for anon on respondents
CREATE POLICY "deny_delete_respondents"
  ON respondents
  FOR DELETE
  TO anon
  USING (false);

-- Explicitly deny DELETE for anon on responses
CREATE POLICY "deny_delete_responses"
  ON responses
  FOR DELETE
  TO anon
  USING (false);
