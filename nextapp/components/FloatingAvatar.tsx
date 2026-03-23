'use client'

import { useEffect, useRef } from 'react'

export default function FloatingAvatar() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    let raf = 0
    let tx = 0, ty = 0 // target
    let cx = 0, cy = 0 // current (lerped)

    const onMove = (e: MouseEvent) => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      // Offset from center, max ±18px
      tx = ((e.clientX / vw) - 0.5) * -18
      ty = ((e.clientY / vh) - 0.5) * -18
    }

    const tick = () => {
      cx += (tx - cx) * 0.06
      cy += (ty - cy) * 0.06
      el.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px)`
      raf = requestAnimationFrame(tick)
    }

    window.addEventListener('mousemove', onMove)
    raf = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('mousemove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div className="fixed bottom-6 right-6 z-50 pointer-events-none" ref={ref}>
      <div className="avatar-float avatar-pulse w-14 h-14 rounded-full bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center shadow-lg shadow-purple-900/50">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="10" r="5" fill="white" fillOpacity="0.9" />
          <path d="M4 24c0-5.523 4.477-10 10-10s10 4.477 10 10" stroke="white" strokeOpacity="0.9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  )
}
