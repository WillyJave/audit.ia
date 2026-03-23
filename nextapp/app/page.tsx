'use client'

import { useState } from 'react'
import { createSession } from '@/lib/session'
import { SessionState, ResponseRecord } from '@/lib/types'
import OnboardingScreen from '@/components/OnboardingScreen'
import QuestionScreen from '@/components/QuestionScreen'
import EndScreen from '@/components/EndScreen'
import FloatingAvatar from '@/components/FloatingAvatar'

type Screen = 'onboarding' | 'question' | 'end'

export default function Home() {
  const [screen, setScreen] = useState<Screen>('onboarding')
  const [session, setSession] = useState<SessionState>(createSession)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [history, setHistory] = useState<number[]>([])

  function handleOnboardingComplete(respondentId: string | null, name: string) {
    setSession(s => ({ ...s, respondentId, respondentName: name }))
    setScreen('question')
  }

  function handleAnswerSubmitted(record: ResponseRecord) {
    setSession(s => ({ ...s, answers: [...s.answers, record] }))
  }

  function handleQuestionComplete(nextIndex: number) {
    if (nextIndex >= 12) {
      setScreen('end')
    } else {
      setHistory(h => [...h, questionIndex])
      setQuestionIndex(nextIndex)
    }
  }

  function handleBack() {
    if (history.length === 0) {
      setScreen('onboarding')
    } else {
      const prev = history[history.length - 1]
      setHistory(h => h.slice(0, -1))
      setQuestionIndex(prev)
      // Remove last answer from session
      setSession(s => ({ ...s, answers: s.answers.slice(0, -1) }))
    }
  }

  return (
    <>
      {screen === 'onboarding' && (
        <OnboardingScreen
          sessionId={session.sessionId}
          onComplete={handleOnboardingComplete}
        />
      )}
      {screen === 'question' && (
        <QuestionScreen
          key={questionIndex}
          index={questionIndex}
          session={session}
          onAnswerSubmitted={handleAnswerSubmitted}
          onComplete={handleQuestionComplete}
          onBack={handleBack}
        />
      )}
      {screen === 'end' && (
        <EndScreen session={session} />
      )}
      <FloatingAvatar />
    </>
  )
}
