'use client'

export default function FloatingAvatar() {
  return (
    <div className="fixed bottom-6 right-6 z-50 pointer-events-none">
      <div className="avatar-float avatar-pulse w-14 h-14 rounded-full bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center shadow-lg shadow-purple-900/50">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="10" r="5" fill="white" fillOpacity="0.9" />
          <path d="M4 24c0-5.523 4.477-10 10-10s10 4.477 10 10" stroke="white" strokeOpacity="0.9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  )
}
