// Gráficos SVG feitos à mão — leves, offline, no tema do app.
import React from 'react'

const ACCENT = '#b8ff2f'
const MUTED = '#7c7c7c'
const LINE = '#2a2a2a'

// Gráfico de linha. series = [{ points:[{x:label,y:num}], color, dashed }]
export function LineChart({ series, height = 160, yLabel, format = (v) => v }) {
  const all = series.flatMap((s) => s.points)
  if (all.length === 0) return <div className="empty small">Sem dados ainda.</div>
  const W = 320, H = height, padL = 34, padR = 10, padT = 12, padB = 22
  const ys = all.map((p) => p.y)
  let minY = Math.min(...ys), maxY = Math.max(...ys)
  if (minY === maxY) { minY -= 1; maxY += 1 }
  const n = Math.max(...series.map((s) => s.points.length))
  const xAt = (i, len) => padL + (len <= 1 ? 0 : (i * (W - padL - padR)) / (len - 1))
  const yAt = (v) => padT + (1 - (v - minY) / (maxY - minY)) * (H - padT - padB)

  const labels = series[0].points.map((p) => p.x)
  const ticks = [minY, (minY + maxY) / 2, maxY]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="none" role="img">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={padL} x2={W - padR} y1={yAt(t)} y2={yAt(t)} stroke={LINE} strokeWidth="1" />
          <text x={4} y={yAt(t) + 4} fill={MUTED} fontSize="9">{format(Math.round(t * 10) / 10)}</text>
        </g>
      ))}
      {series.map((s, si) => {
        const d = s.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i, s.points.length)} ${yAt(p.y)}`).join(' ')
        return (
          <g key={si}>
            <path d={d} fill="none" stroke={s.color || ACCENT} strokeWidth="2"
              strokeDasharray={s.dashed ? '4 4' : 'none'} strokeLinejoin="round" strokeLinecap="round" />
            {!s.dashed && s.points.map((p, i) => (
              <circle key={i} cx={xAt(i, s.points.length)} cy={yAt(p.y)} r="2.5" fill={s.color || ACCENT} />
            ))}
          </g>
        )
      })}
      {labels.map((l, i) => (
        (i === 0 || i === labels.length - 1 || (labels.length <= 7)) &&
        <text key={i} x={xAt(i, labels.length)} y={H - 6} fill={MUTED} fontSize="9" textAnchor="middle">{l}</text>
      ))}
    </svg>
  )
}

// Gráfico de barras agrupadas. data = [{ label, value }]
export function BarChart({ data, height = 170, format = (v) => v, color = ACCENT }) {
  if (!data || data.length === 0) return <div className="empty small">Sem dados ainda.</div>
  const W = 320, H = height, padL = 34, padR = 8, padT = 10, padB = 34
  const maxV = Math.max(...data.map((d) => d.value), 1)
  const bw = (W - padL - padR) / data.length
  const yAt = (v) => padT + (1 - v / maxV) * (H - padT - padB)
  const ticks = [0, maxV / 2, maxV]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={padL} x2={W - padR} y1={yAt(t)} y2={yAt(t)} stroke={LINE} strokeWidth="1" />
          <text x={4} y={yAt(t) + 4} fill={MUTED} fontSize="9">{format(Math.round(t))}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const x = padL + i * bw + bw * 0.16
        const w = bw * 0.68
        const y = yAt(d.value)
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={H - padB - y} rx="3" fill={color} opacity="0.9" />
            <text x={x + w / 2} y={H - 20} fill={MUTED} fontSize="9" textAnchor="middle">{d.label}</text>
            <text x={x + w / 2} y={H - 8} fill={MUTED} fontSize="8" textAnchor="middle">{format(Math.round(d.value))}</text>
          </g>
        )
      })}
    </svg>
  )
}
