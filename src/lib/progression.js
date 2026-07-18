// Motor de progressão dupla (spec §3.6) e alerta de estagnação (§3.7).
import { db } from '../db/db.js'

// e1RM estimado (Epley) — métrica única para comparar sessões.
export function e1rm(weight, reps) {
  if (!weight || !reps) return 0
  return weight * (1 + reps / 30)
}

// Agrupa os sets de uma sessão por exercício.
function groupBySession(sets) {
  const map = new Map()
  for (const s of sets) {
    if (!map.has(s.sessionId)) map.set(s.sessionId, [])
    map.get(s.sessionId).push(s)
  }
  return map
}

// Melhor e1RM da sessão para um exercício + carga de topo usada.
function sessionBest(sets) {
  let best = 0
  let topWeight = 0
  for (const s of sets) {
    best = Math.max(best, e1rm(s.weight, s.reps))
    topWeight = Math.max(topWeight, s.weight || 0)
  }
  return { best, topWeight }
}

// Calcula a meta do dia para um exercício, a partir do histórico.
// Retorna { targetWeight, targetReps, progressed, reason, hasHistory, stagnant }.
export function computeTarget(exercise, sessionsSetsDesc) {
  // sessionsSetsDesc: array de sessões (mais recente primeiro), cada uma = array de sets desse exercício.
  const last = sessionsSetsDesc[0]

  if (!last || last.length === 0) {
    return {
      targetWeight: null,
      targetReps: exercise.repMin,
      progressed: false,
      hasHistory: false,
      stagnant: false,
      reason: 'Primeira vez — escolha uma carga que você consiga fazer com folga.',
    }
  }

  // Carga usada na última: moda/máximo das séries de trabalho.
  const usedWeight = Math.max(...last.map((s) => s.weight || 0))
  const workSets = last.filter((s) => (s.weight || 0) >= usedWeight - 0.01)

  // Todas as séries bateram o topo da faixa com RIR <= 1?
  const allTop = workSets.every((s) => s.reps >= exercise.repMax && (s.rir ?? 4) <= 1)

  let target
  if (allTop) {
    target = {
      targetWeight: round(usedWeight + exercise.increment),
      targetReps: exercise.repMin,
      progressed: true,
      hasHistory: true,
      reason: `Bateu ${exercise.repMax} reps com folga na última — subiu a carga.`,
    }
  } else {
    const minReps = Math.min(...workSets.map((s) => s.reps))
    const goalReps = Math.min(minReps + 1, exercise.repMax)
    target = {
      targetWeight: round(usedWeight),
      targetReps: goalReps,
      progressed: false,
      hasHistory: true,
      reason: 'Mantenha a carga — meta é somar 1 rep em alguma série.',
    }
  }

  target.stagnant = isStagnant(sessionsSetsDesc)
  return target
}

// Estagnação: 3 sessões seguidas sem aumento de carga nem de reps (e1RM não sobe).
export function isStagnant(sessionsSetsDesc) {
  const bests = sessionsSetsDesc.slice(0, 3).map((sets) => sessionBest(sets).best)
  if (bests.length < 3) return false
  // Nenhuma melhora entre as 3 mais recentes (b0 <= b1 <= b2, sem subir).
  return bests[0] <= bests[1] + 0.01 && bests[1] <= bests[2] + 0.01
}

function round(n) {
  // arredonda para 0,25 kg (menor anilha comum) mantendo passos de 2,5/5 exatos
  return Math.round(n * 4) / 4
}

// Carrega o histórico de um exercício e devolve as sessões (sets) mais recentes primeiro.
export async function loadExerciseHistory(exerciseId, limit = 12) {
  const setsAll = await db.sets.where('exerciseId').equals(exerciseId).toArray()
  if (setsAll.length === 0) return []
  const sessions = await db.sessions.where('status').equals('done').toArray()
  const doneIds = new Set(sessions.map((s) => s.id))
  const dateById = new Map(sessions.map((s) => [s.id, s.date]))
  const grouped = groupBySession(setsAll.filter((s) => doneIds.has(s.sessionId)))
  const arr = [...grouped.entries()].map(([sid, sets]) => ({ sid, date: dateById.get(sid), sets }))
  arr.sort((a, b) => (a.date < b.date ? 1 : -1)) // desc por data
  return arr.slice(0, limit)
}
