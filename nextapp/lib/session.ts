import { ResponseRecord, SessionState } from './types'

// In-memory session state (client-side only)
export function createSession(): SessionState {
  return {
    sessionId: crypto.randomUUID(),
    respondentId: null,
    respondentName: '',
    answers: []
  }
}

export function addAnswer(state: SessionState, record: ResponseRecord): SessionState {
  return { ...state, answers: [...state.answers, record] }
}
