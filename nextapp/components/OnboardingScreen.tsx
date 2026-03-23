'use client'

import { useState } from 'react'
import { insertRespondent } from '@/lib/supabase'

interface Props {
  sessionId: string
  onComplete: (respondentId: string | null, name: string) => void
}

export default function OnboardingScreen({ sessionId, onComplete }: Props) {
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [empresa, setEmpresa] = useState('')
  const [loading, setLoading] = useState(false)

  const canSubmit = name.trim().length > 0 && role.trim().length > 0 && empresa.trim().length > 0

  async function handleSubmit() {
    if (!canSubmit) return
    setLoading(true)
    try {
      const respondentId = await insertRespondent({ name: name.trim(), role: role.trim(), empresa: empresa.trim(), session_id: sessionId })
      onComplete(respondentId, name.trim())
    } catch {
      onComplete(null, name.trim())
    }
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center p-6 z-10 animate-fade-in">
      <div className="w-full max-w-xl bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-10">

        {/* Welcome header */}
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-widest uppercase text-purple-400 mb-3">Bienvenido</p>
          <h1 className="text-3xl font-bold text-white leading-tight mb-3">
            Diagnóstico de Automatización con IA
          </h1>
          <p className="text-base text-white/60 leading-relaxed">
            Esta herramienta te ayuda a identificar qué partes de tu trabajo pueden automatizarse con inteligencia artificial.
            Responde 12 preguntas breves y recibirás un diagnóstico personalizado de oportunidades de automatización.
          </p>
        </div>

        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-white/70">Nombre *</label>
            <input
              className="bg-white/6 border border-white/15 rounded-xl px-4 py-3 text-white text-base outline-none focus:border-purple-500/60 placeholder:text-white/30"
              placeholder="Tu nombre completo"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && canSubmit && handleSubmit()}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-white/70">Empresa *</label>
            <input
              className="bg-white/6 border border-white/15 rounded-xl px-4 py-3 text-white text-base outline-none focus:border-purple-500/60 placeholder:text-white/30"
              placeholder="Nombre de tu empresa u organización"
              value={empresa}
              onChange={e => setEmpresa(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && canSubmit && handleSubmit()}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-white/70">Cargo / Área *</label>
            <input
              className="bg-white/6 border border-white/15 rounded-xl px-4 py-3 text-white text-base outline-none focus:border-purple-500/60 placeholder:text-white/30"
              placeholder="Ej. Analista de Operaciones"
              value={role}
              onChange={e => setRole(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && canSubmit && handleSubmit()}
            />
          </div>
        </div>

        <div className="flex justify-start">
          <button
            onClick={handleSubmit}
            disabled={!canSubmit || loading}
            className="px-8 py-3 rounded-xl font-semibold text-white text-base bg-gradient-to-r from-purple-600 to-blue-500 disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
          >
            {loading ? 'Cargando...' : 'Comenzar →'}
          </button>
        </div>
      </div>
    </div>
  )
}
