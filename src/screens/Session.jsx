import React, { useEffect, useState, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db.js'
import { WORKOUT_NAMES } from '../data/workouts.js'
import { computeTarget, loadExerciseHistory } from '../lib/progression.js'
import { Stepper } from '../components/Stepper.jsx'
import RestTimer from '../components/RestTimer.jsx'

export default function Session({ sessionId, onExit }) {
  const [targets, setTargets] = useState(null)
  const [rest, setRest] = useState(null) // timestamp de início do descanso

  const session = useLiveQuery(() => db.sessions.get(sessionId), [sessionId])
  const exercises = useLiveQuery(async () => {
    if (!session) return null
    return db.exercises.where('workout').equals(session.workout).sortBy('order')
  }, [session?.workout])
  const sets = useLiveQuery(
    () => db.sets.where('sessionId').equals(sessionId).toArray(),
    [sessionId], []
  )

  // Calcula a meta do dia de cada exercício a partir do histórico (uma vez).
  useEffect(() => {
    let alive = true
    if (!exercises) return
    ;(async () => {
      const map = {}
      for (const ex of exercises) {
        const hist = await loadExerciseHistory(ex.id)
        map[ex.id] = computeTarget(ex, hist.map((h) => h.sets))
      }
      if (alive) setTargets(map)
    })()
    return () => { alive = false }
  }, [exercises])

  const setsByExercise = useMemo(() => {
    const m = {}
    for (const s of sets || []) (m[s.exerciseId] ||= []).push(s)
    for (const k in m) m[k].sort((a, b) => a.ts - b.ts)
    return m
  }, [sets])

  async function logSet(ex, payload) {
    await db.sets.add({
      sessionId, exerciseId: ex.id, ts: Date.now(),
      weight: payload.weight, reps: payload.reps, rir: payload.rir,
    })
    setRest(Date.now())
  }

  async function undoLast(exId) {
    const list = setsByExercise[exId]
    if (list && list.length) await db.sets.delete(list[list.length - 1].id)
  }

  async function finish() {
    const total = (sets || []).length
    if (total === 0) {
      // nada registrado: descarta a sessão vazia
      await db.sessions.delete(sessionId)
    } else {
      await db.sessions.update(sessionId, { status: 'done', finishedAt: Date.now() })
    }
    onExit()
  }

  if (!session || !exercises || !targets) {
    return <div className="screen"><div className="empty">Carregando sessão…</div></div>
  }

  const totalSets = (sets || []).length

  return (
    <div className="app">
      <main>
        <div className="screen">
          <div className="row between" style={{ marginBottom: 6 }}>
            <button className="link" onClick={onExit}>‹ Voltar</button>
            <div className="muted small">{totalSets} séries</div>
          </div>
          <div className="screen-title" style={{ marginBottom: 12 }}>
            Treino {session.workout} · {WORKOUT_NAMES[session.workout]}
          </div>

          {exercises.map((ex) => (
            <ExerciseCard
              key={ex.id}
              ex={ex}
              target={targets[ex.id]}
              logged={setsByExercise[ex.id] || []}
              onLog={(p) => logSet(ex, p)}
              onUndo={() => undoLast(ex.id)}
            />
          ))}

          <button className="btn primary" style={{ marginTop: 8 }} onClick={finish}>
            ✓ Encerrar treino
          </button>
        </div>
      </main>

      {rest !== null && (
        <RestTimer key={rest} startAt={rest} onDismiss={() => setRest(null)} />
      )}
    </div>
  )
}

function ExerciseCard({ ex, target, logged, onLog, onUndo }) {
  const [weight, setWeight] = useState(target.targetWeight ?? 0)
  const [reps, setReps] = useState(target.targetReps ?? ex.repMin)
  const [rir, setRir] = useState(2)

  const doneSets = logged.length
  const allDone = doneSets >= ex.sets

  return (
    <div className="card">
      <div className="row between">
        <div className="grow">
          <div style={{ fontWeight: 600 }}>{ex.order}. {ex.name}</div>
          <div className="tiny muted">{ex.sets}×{ex.repMin}-{ex.repMax} · {ex.muscle}</div>
        </div>
        <div className="chip-row" style={{ justifyContent: 'flex-end' }}>
          {target.progressed && <span className="pill up">↑ progrediu</span>}
          {target.stagnant && <span className="pill stag">estagnado</span>}
        </div>
      </div>

      {/* Meta do dia — o número é o herói */}
      <div className="row between" style={{ alignItems: 'flex-end', margin: '10px 0 4px' }}>
        <div>
          <div className="tiny muted">Meta de hoje</div>
          {target.targetWeight != null ? (
            <div>
              <span className={`hero-num ${target.progressed ? 'up' : ''}`}>{fmt(target.targetWeight)}</span>
              <span className="unit"> kg × {target.targetReps}</span>
            </div>
          ) : (
            <div className="big-num muted">— kg</div>
          )}
        </div>
        <div className="tiny muted" style={{ textAlign: 'right', maxWidth: 130 }}>{target.reason}</div>
      </div>

      {/* Séries já registradas */}
      {logged.length > 0 && (
        <div className="chip-row" style={{ margin: '6px 0 12px' }}>
          {logged.map((s, i) => (
            <span key={s.id} className="pill">
              {i + 1}: {fmt(s.weight)}kg × {s.reps} · RIR {s.rir}
            </span>
          ))}
          <button className="link tiny" onClick={onUndo}>desfazer</button>
        </div>
      )}

      {/* Registro da série */}
      {!allDone ? (
        <>
          <div style={{ height: 6 }} />
          <Stepper label="kg" value={weight} onChange={setWeight} step={ex.increment >= 5 ? 2.5 : 1} decimals={weight % 1 ? 1 : 0} />
          <div style={{ height: 10 }} />
          <div className="row" style={{ gap: 10 }}>
            <div className="grow"><Stepper label="reps" value={reps} onChange={setReps} step={1} min={1} /></div>
            <div className="grow"><Stepper label="RIR" value={rir} onChange={setRir} step={1} min={0} max={4} /></div>
          </div>
          <div style={{ height: 10 }} />
          <button className="btn" onClick={() => onLog({ weight, reps, rir })}>
            + Registrar série {doneSets + 1} de {ex.sets}
          </button>
        </>
      ) : (
        <div className="notice info center">Todas as {ex.sets} séries registradas ✓</div>
      )}
    </div>
  )
}

function fmt(n) {
  return Number.isInteger(n) ? n : n.toFixed(1).replace('.', ',')
}
