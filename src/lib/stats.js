// Estatísticas para gráficos e resumos (spec §3.8 e §5).
import { e1rm } from './progression.js'
import { weekStartISO } from './date.js'

// Média móvel de N pontos sobre uma série [{x, y}] ordenada por x.
export function movingAverage(points, window = 7) {
  return points.map((p, i) => {
    const start = Math.max(0, i - window + 1)
    const slice = points.slice(start, i + 1)
    const avg = slice.reduce((s, q) => s + q.y, 0) / slice.length
    return { x: p.x, y: avg }
  })
}

// Volume semanal por grupo muscular = Σ (reps × carga) das séries da semana.
// sets: [{...set, date, muscle}]  -> { weekStart: { muscle: volume } }
export function weeklyVolumeByMuscle(setsWithMeta) {
  const out = {}
  for (const s of setsWithMeta) {
    const wk = weekStartISO(new Date(s.date.replace(/-/g, '/')))
    if (!out[wk]) out[wk] = {}
    out[wk][s.muscle] = (out[wk][s.muscle] || 0) + (s.reps || 0) * (s.weight || 0)
  }
  return out
}

// Recorde pessoal por exercício: maior carga e maior e1RM.
export function personalRecords(setsByExercise) {
  // setsByExercise: Map(exerciseId -> {name, sets:[...]})
  const prs = []
  for (const [id, { name, sets }] of setsByExercise) {
    let maxW = 0, maxWReps = 0, maxE = 0, maxEDate = null
    for (const s of sets) {
      if ((s.weight || 0) > maxW) { maxW = s.weight; maxWReps = s.reps }
      const e = e1rm(s.weight, s.reps)
      if (e > maxE) { maxE = e; maxEDate = s.date }
    }
    if (maxW > 0) prs.push({ id, name, maxW, maxWReps, e1rm: maxE, date: maxEDate })
  }
  prs.sort((a, b) => b.e1rm - a.e1rm)
  return prs
}
