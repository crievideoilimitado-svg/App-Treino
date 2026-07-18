import React from 'react'

// Campo numérico grande com +/- (spec §3.5). Uso com uma mão, sem teclado.
export function Stepper({ label, value, onChange, step = 1, min = 0, max = 999, decimals = 0 }) {
  const clamp = (v) => Math.min(max, Math.max(min, v))
  const fmt = (v) => (decimals ? v.toFixed(decimals).replace('.', ',') : String(v))
  return (
    <div className="stepper">
      <button type="button" aria-label="menos" onClick={() => onChange(clamp(round(value - step)))}>−</button>
      <div className="value">
        <span className="n">{fmt(value)}</span>
        <span className="lbl">{label}</span>
      </div>
      <button type="button" aria-label="mais" onClick={() => onChange(clamp(round(value + step)))}>+</button>
    </div>
  )
}

function round(n) {
  return Math.round(n * 100) / 100
}
