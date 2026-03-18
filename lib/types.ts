export type Category = 'PROCESO' | 'HERRAMIENTAS' | 'FRICCIONES' | 'DATOS' | 'IMPACTO' | 'ADOPCIÓN IA'

export interface Question {
  id: number
  category: Category
  text: string
  predefinedProbe: string
}

export interface ResponseRecord {
  id?: string
  respondent_id: string | null
  question_id: number
  category: string
  question_text: string
  answer: string
  is_followup: boolean
  followup_type: 'predefined_probe' | 'ai_generated' | null
  parent_response_id: string | null
}

export type FollowupDecision =
  | { type: 'ai_generated'; text: string }
  | { type: 'predefined_probe'; text: string }
  | { type: 'none' }

export interface SessionState {
  sessionId: string
  respondentId: string | null
  respondentName: string
  answers: ResponseRecord[]
}
