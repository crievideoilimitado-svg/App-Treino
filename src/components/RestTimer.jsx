import React, { useEffect, useState } from 'react'

// Cronômetro de descanso (spec §3.2/§8: uma das poucas animações permitidas).
export default function RestTimer({ startAt, onDismiss, target = 90 }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])
  const elapsed = Math.floor((now - startAt) / 1000)
  const remaining = target - elapsed
  const done = remaining <= 0
  const mm = String(Math.floor(Math.abs(remaining) / 60)).padStart(1, '0')
  const ss = String(Math.abs(remaining) % 60).padStart(2, '0')

  return (
    <div className={`rest-timer ${done ? 'done' : ''}`}>
      <div className="t">{done ? '00:00' : `${mm}:${ss}`}</div>
      <div className="grow small muted">
        {done ? 'Descanso completo — próxima série' : 'Descanso'}
      </div>
      <button className="btn sm ghost" onClick={onDismiss}>{done ? 'Ok' : 'Pular'}</button>
    </div>
  )
}
