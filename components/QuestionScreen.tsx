'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { QUESTIONS } from '@/lib/questions'
import { SessionState, ResponseRecord, FollowupDecision } from '@/lib/types'
import { insertResponse } from '@/lib/supabase'
import { evaluateFollowup } from '@/app/actions'
import { synthesizeSpeech } from '@/app/tts'

const CATEGORY_COLORS: Record<string, string> = {
  'PROCESO':      'text-purple-400',
  'HERRAMIENTAS': 'text-blue-400',
  'FRICCIONES':   'text-red-400',
  'DATOS':        'text-emerald-400',
  'IMPACTO':      'text-amber-400',
  'ADOPCIÓN IA':  'text-pink-400',
}

const WORD_DELAY_MS = 120 // ms between each word appearing

interface FollowupState {
  decision: FollowupDecision
  answer: string
  submitted: boolean
  responseId: string | null
}

interface Props {
  index: number
  session: SessionState
  onAnswerSubmitted: (record: ResponseRecord) => void
  onComplete: (nextIndex: number) => void
  onBack: () => void
}

// Web Speech API types
interface ISpeechRecognition extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: ISpeechRecognitionEvent) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start(): void
  stop(): void
}
interface ISpeechRecognitionEvent {
  results: { [index: number]: { [index: number]: { transcript: string } } }
}
interface ISpeechRecognitionConstructor { new(): ISpeechRecognition }
declare global {
  interface Window {
    SpeechRecognition: ISpeechRecognitionConstructor
    webkitSpeechRecognition: ISpeechRecognitionConstructor
  }
}

export default function QuestionScreen({ index, session, onAnswerSubmitted, onComplete, onBack }: Props) {
  const question = QUESTIONS[index]
  const chars = question.text.length

  // Word-by-word reveal
  const [visibleCount, setVisibleCount] = useState(0)
  const [revealDone, setRevealDone] = useState(false)
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // TTS state
  const [speaking, setSpeaking] = useState(false)
  const [spokenOnce, setSpokenOnce] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const cachedDataUrlRef = useRef<string | null>(null) // cache so replay is instant

  // Recording
  const [recording, setRecording] = useState(false)
  const recognitionRef = useRef<ISpeechRecognition | null>(null)

  // Answer / submission
  const [answer, setAnswer] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [responseId, setResponseId] = useState<string | null>(null)
  const [followups, setFollowups] = useState<FollowupState[]>([])
  const [evaluating, setEvaluating] = useState(false)

  const categoryColor = CATEGORY_COLORS[question.category] ?? 'text-white/50'
  const progress = ((index + 1) / 12) * 100

  // Start TTS — fetches audio once, replays from cache on subsequent calls
  const speakQuestion = useCallback(async (isReplay = false) => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    window.speechSynthesis.cancel()
    setSpeaking(true)

    // Use cached data URL on replay — no new API call
    const dataUrl = cachedDataUrlRef.current ?? await synthesizeSpeech(question.text)

    if (dataUrl) {
      cachedDataUrlRef.current = dataUrl
      const audio = new Audio(dataUrl)
      audioRef.current = audio

      const startRevealAndPlay = () => {
        const durationMs = audio.duration * 1000
        const delayPerChar = Math.max(18, (durationMs * 0.88) / chars)
        if (!isReplay) {
          // Only animate on first play
          if (revealTimer.current) clearTimeout(revealTimer.current)
          setVisibleCount(0)
          scheduleNextWord(0, delayPerChar)
        }
        audio.play()
      }

      if (audio.readyState >= 1) {
        startRevealAndPlay()
      } else {
        audio.onloadedmetadata = startRevealAndPlay
      }

      audio.onended = () => { setSpeaking(false); setSpokenOnce(true) }
      audio.onerror = () => {
        setSpeaking(false)
        setSpokenOnce(true)
        if (!isReplay) scheduleNextWord(0, 28)
      }
      return
    }

    // Fallback: browser TTS
    if (!isReplay) scheduleNextWord(0, 28)
    const utt = new SpeechSynthesisUtterance(question.text)
    utt.lang = 'es-CO'
    utt.rate = 1.0
    utt.pitch = 1.0
    const voices = window.speechSynthesis.getVoices()
    const preferred = ['Paulina', 'Monica', 'Jorge', 'Microsoft Sabina', 'Microsoft Raul', 'Google español']
    const picked = preferred.reduce<SpeechSynthesisVoice | null>((found, name) => {
      if (found) return found
      return voices.find(v => v.name.includes(name)) ?? null
    }, null) ?? voices.find(v => v.lang.startsWith('es')) ?? null
    if (picked) utt.voice = picked
    utt.onend = () => { setSpeaking(false); setSpokenOnce(true) }
    utt.onerror = () => { setSpeaking(false); setSpokenOnce(true) }
    window.speechSynthesis.speak(utt)
  }, [question.text]) // eslint-disable-line react-hooks/exhaustive-deps

  // Word reveal + auto-speak on mount
  useEffect(() => {
    setVisibleCount(0)
    setRevealDone(false)
    setSpokenOnce(false)
    setSpeaking(false)
    cachedDataUrlRef.current = null // clear cache for new question

    const startDelay = setTimeout(() => {
      speakQuestion(false)
    }, 200)

    return () => {
      clearTimeout(startDelay)
      if (revealTimer.current) clearTimeout(revealTimer.current)
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null }
      window.speechSynthesis.cancel()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  function scheduleNextWord(current: number, delayMs: number) {
    if (current >= chars) {
      setRevealDone(true)
      return
    }
    revealTimer.current = setTimeout(() => {
      setVisibleCount(current + 1)
      scheduleNextWord(current + 1, delayMs)
    }, delayMs)
  }

  // Unified stop audio helper
  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    window.speechSynthesis.cancel()
    setSpeaking(false)
    setSpokenOnce(true)
  }

  // Click anywhere on the screen while revealing/speaking
  function handleScreenClick() {
    if (!revealDone) {
      if (revealTimer.current) clearTimeout(revealTimer.current)
      setVisibleCount(chars)
      setRevealDone(true)
    }
  }

  function handleChipClick(e: React.MouseEvent) {
    e.stopPropagation()
    if (!revealDone) {
      if (revealTimer.current) clearTimeout(revealTimer.current)
      setVisibleCount(chars)
      setRevealDone(true)
    }
    stopAudio()
  }

  function handleReplay(e: React.MouseEvent) {
    e.stopPropagation()
    speakQuestion(true) // replay from cache, no word animation
  }

  // Voice recording
  const handleRecord = useCallback(() => {
    if (recording) {
      recognitionRef.current?.stop()
      setRecording(false)
      return
    }
    const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!SR) {
      alert('Tu navegador no soporta reconocimiento de voz. Usa Chrome o Edge.')
      return
    }
    const rec = new SR()
    rec.lang = 'es-MX'
    rec.continuous = false
    rec.interimResults = false
    rec.onresult = (e: ISpeechRecognitionEvent) => {
      const transcript = e.results[0][0].transcript
      setAnswer(prev => prev ? `${prev} ${transcript}` : transcript)
    }
    rec.onend = () => setRecording(false)
    rec.onerror = () => setRecording(false)
    recognitionRef.current = rec
    rec.start()
    setRecording(true)
  }, [recording])

  async function handleSubmitMain() {
    if (!answer.trim() || loading) return
    setLoading(true)
    const record: ResponseRecord = {
      respondent_id: session.respondentId,
      question_id: question.id,
      category: question.category,
      question_text: question.text,
      answer: answer.trim(),
      is_followup: false,
      followup_type: null,
      parent_response_id: null,
    }
    let id: string | null = null
    try { id = await insertResponse(record) } catch { /* continue */ }
    onAnswerSubmitted({ ...record, id: id ?? undefined })
    setResponseId(id)
    setSubmitted(true)
    setLoading(false)
    setEvaluating(true)
    const decision = await evaluateFollowup(question, answer.trim())
    setEvaluating(false)
    if (decision.type !== 'none') {
      setFollowups([{ decision, answer: '', submitted: false, responseId: null }])
    } else {
      onComplete(index + 1)
    }
  }

  async function handleSubmitFollowup(fuIndex: number) {
    const fu = followups[fuIndex]
    if (!fu.answer.trim()) return
    const record: ResponseRecord = {
      respondent_id: session.respondentId,
      question_id: question.id,
      category: question.category,
      question_text: fu.decision.type !== 'none' ? (fu.decision as { text: string }).text : '',
      answer: fu.answer.trim(),
      is_followup: true,
      followup_type: fu.decision.type as 'predefined_probe' | 'ai_generated',
      parent_response_id: fuIndex === 0 ? responseId : followups[fuIndex - 1].responseId,
    }
    let id: string | null = null
    try { id = await insertResponse(record) } catch { /* continue */ }
    onAnswerSubmitted({ ...record, id: id ?? undefined })
    const updated = followups.map((f, i) => i === fuIndex ? { ...f, submitted: true, responseId: id } : f)
    if (fuIndex + 1 < 2) {
      setEvaluating(true)
      const decision = await evaluateFollowup(question, fu.answer.trim())
      setEvaluating(false)
      if (decision.type !== 'none') {
        setFollowups([...updated, { decision, answer: '', submitted: false, responseId: null }])
        return
      }
    }
    setFollowups(updated)
    onComplete(index + 1)
  }

  return (
    <div
      className="absolute inset-0 flex flex-col z-10 animate-fade-in"
      onClick={handleScreenClick}
    >
      {/* Progress bar */}
      <div className="fixed top-0 left-0 right-0 z-20 px-8 pt-5 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <button
            onClick={e => { e.stopPropagation(); onBack() }}
            className="flex items-center gap-1.5 text-xs text-white/30 hover:text-white/60 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M9 11L5 7l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {index === 0 ? 'Inicio' : 'Anterior'}
          </button>
          <span className="text-xs text-white/30 font-medium tabular-nums">{index + 1} / 12</span>
        </div>
        <div className="w-full h-px bg-white/8 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-purple-500 to-blue-400 rounded-full transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Main content — fullscreen centered */}
      <div className="flex-1 flex flex-col justify-center px-8 md:px-16 lg:px-24 pt-20 pb-10 w-full max-w-5xl mx-auto">

        {/* Category label */}
        <p className={`text-xs font-bold tracking-widest uppercase mb-6 ${categoryColor}`}>
          {question.category}
        </p>

        {/* Question text — smooth character reveal */}
        <div className="mb-4 cursor-default select-none" style={{ minHeight: '5rem' }}>
          <h2 className="text-3xl md:text-4xl font-semibold text-white leading-snug">
            <span
              style={{
                opacity: visibleCount > 0 ? 1 : 0,
                filter: revealDone ? 'blur(0px)' : `blur(${Math.max(0, 3 - visibleCount * 0.15)}px)`,
                transition: 'opacity 0.4s ease, filter 0.5s ease',
              }}
            >
              {question.text.slice(0, visibleCount)}
            </span>
            {!revealDone && visibleCount > 0 && (
              <span
                className="inline-block w-0.5 h-8 bg-purple-400 ml-0.5 align-middle"
                style={{ animation: 'cursorBlink 0.8s ease-in-out infinite' }}
              />
            )}
          </h2>
        </div>

        {/* Audio chip */}
        <div className="mb-8 flex items-center gap-3">
          {speaking ? (
            <button
              onClick={handleChipClick}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-purple-500/15 border border-purple-500/30 text-purple-300 hover:bg-purple-500/25 transition-all"
            >
              <span className="flex gap-0.5">
                {[0,1,2].map(i => (
                  <span key={i} className="w-0.5 h-3 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </span>
              Reproduciendo · detener
            </button>
          ) : spokenOnce ? (
            <button
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white/5 border border-white/10 text-white/40 hover:text-white/70 hover:bg-white/10 transition-all"
            >
              <svg width="11" height="11" viewBox="0 0 11 11" fill="currentColor">
                <path d="M2 2l7 3.5-7 3.5V2z"/>
              </svg>
              Volver a escuchar
            </button>
          ) : null}

          {!revealDone && (
            <span className="text-xs text-white/20 pointer-events-none">Haz clic para ver el texto</span>
          )}
        </div>

        {/* Answer area — appears after reveal */}
        {revealDone && (
          <div className="animate-slide-up" onClick={e => e.stopPropagation()}>
            <textarea
              className="w-full min-h-32 bg-white/[0.04] border border-white/10 rounded-2xl px-5 py-4 text-white text-base resize-none outline-none focus:border-purple-500/50 focus:bg-white/[0.06] placeholder:text-white/20 read-only:opacity-50 read-only:cursor-default transition-all"
              placeholder="Escribe tu respuesta aquí..."
              value={answer}
              onChange={e => setAnswer(e.target.value)}
              readOnly={submitted}
              rows={4}
              autoFocus
            />

            {!submitted && (
              <div className="mt-4 flex items-center gap-3 flex-wrap">
                <button
                  onClick={handleSubmitMain}
                  disabled={!answer.trim() || loading}
                  className="px-7 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-purple-600 to-blue-500 disabled:opacity-25 disabled:cursor-not-allowed hover:opacity-90 transition-opacity text-sm"
                >
                  {loading ? 'Guardando...' : 'Continuar →'}
                </button>

                <button
                  onClick={handleRecord}
                  className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium text-sm border transition-all ${
                    recording
                      ? 'bg-red-500/15 border-red-400/50 text-red-300 mic-recording'
                      : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/70'
                  }`}
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="4.5" y="1" width="5" height="7" rx="2.5"/>
                    <path d="M2 7a5 5 0 0 0 10 0" strokeLinecap="round"/>
                    <line x1="7" y1="12" x2="7" y2="13.5" strokeLinecap="round"/>
                  </svg>
                  {recording ? 'Grabando...' : 'Enviar audio'}
                </button>

                <button
                  onClick={() => onComplete(index + 1)}
                  className="ml-auto text-xs text-white/25 hover:text-white/50 transition-colors"
                >
                  Saltar →
                </button>
              </div>
            )}

            {/* Follow-ups */}
            {followups.map((fu, i) => (
              <div key={i} className="mt-8 animate-fade-in">
                <p className="text-lg font-medium text-purple-200 leading-relaxed mb-3">
                  ↳ {fu.decision.type !== 'none' && (fu.decision as { text: string }).text}
                </p>
                <textarea
                  className="w-full min-h-28 bg-white/[0.04] border border-white/10 rounded-2xl px-5 py-4 text-white text-base resize-none outline-none focus:border-purple-500/50 focus:bg-white/[0.06] placeholder:text-white/20 read-only:opacity-50 read-only:cursor-default transition-all"
                  placeholder="Escribe tu respuesta aquí..."
                  value={fu.answer}
                  onChange={e => setFollowups(fus => fus.map((f, j) => j === i ? { ...f, answer: e.target.value } : f))}
                  readOnly={fu.submitted}
                  rows={3}
                />
                {!fu.submitted && (
                  <div className="mt-3">
                    <button
                      onClick={() => handleSubmitFollowup(i)}
                      disabled={!fu.answer.trim()}
                      className="px-7 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-purple-600 to-blue-500 disabled:opacity-25 disabled:cursor-not-allowed hover:opacity-90 transition-opacity text-sm"
                    >
                      Continuar →
                    </button>
                  </div>
                )}
              </div>
            ))}

            {evaluating && (
              <p className="mt-4 text-xs text-white/25 animate-pulse">Evaluando respuesta...</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
