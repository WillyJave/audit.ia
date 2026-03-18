'use client'

import { useState } from 'react'
import { SessionState, ResponseRecord } from '@/lib/types'

interface Props {
  session: SessionState
}

export default function EndScreen({ session }: Props) {
  const [modalOpen, setModalOpen] = useState(false)

  const mainAnswers = session.answers.filter(a => !a.is_followup)
  const grouped = mainAnswers.reduce<Record<string, ResponseRecord[]>>((acc, a) => {
    if (!acc[a.category]) acc[a.category] = []
    acc[a.category].push(a)
    return acc
  }, {})

  function exportJSON() {
    const blob = new Blob([JSON.stringify(session.answers, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'respuestas-diagnostico.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center p-6 z-10 animate-fade-in">
      <div className="flex flex-col items-center gap-7 text-center">
        {/* Animated checkmark */}
        <svg className="w-20 h-20" viewBox="0 0 52 52">
          <circle className="checkmark-circle" cx="26" cy="26" r="25" />
          <path className="checkmark-check" d="M14 27 l7 7 l17-17" />
        </svg>

        <div>
          <h1 className="text-3xl font-bold text-white">¡Diagnóstico completado!</h1>
          <p className="text-white/50 mt-2">Gracias por compartir tu experiencia.</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl px-8 py-5 text-left w-full max-w-sm">
          <div className="text-lg font-semibold text-white">{session.respondentName}</div>
          <div className="text-sm text-white/40 mt-1">{mainAnswers.length} preguntas respondidas</div>
        </div>

        <div className="flex gap-3 flex-wrap justify-center">
          <button
            onClick={() => setModalOpen(true)}
            className="px-6 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-purple-600 to-blue-500 hover:opacity-90 transition-opacity"
          >
            Ver resumen
          </button>
          <button
            onClick={exportJSON}
            className="px-6 py-3 rounded-xl font-semibold text-white bg-white/8 border border-white/15 hover:bg-white/13 transition-colors"
          >
            Exportar respuestas
          </button>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6 animate-fade-in"
          onClick={e => { if (e.target === e.currentTarget) setModalOpen(false) }}
        >
          <div className="bg-[#13132a] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/8 shrink-0">
              <h2 className="text-lg font-bold text-white">Resumen de respuestas</h2>
              <button
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/8 text-white/60 hover:bg-white/14 transition-colors text-lg"
              >×</button>
            </div>
            <div className="overflow-y-auto p-6 flex-1">
              {Object.entries(grouped).map(([category, answers]) => (
                <div key={category} className="mb-7">
                  <div className="text-xs font-bold tracking-widest uppercase text-white/30 mb-3">{category}</div>
                  {answers.map((a, i) => (
                    <div key={i} className="mb-4">
                      <div className="text-xs font-semibold text-white/60 mb-1">{a.question_text}</div>
                      <div className="text-sm text-white bg-white/4 rounded-lg px-3 py-2 leading-relaxed">{a.answer}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
