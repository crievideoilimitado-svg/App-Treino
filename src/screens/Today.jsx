import React from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting } from '../db/db.js'
import { WEEKDAY_MAP, WORKOUT_NAMES } from '../data/workouts.js'
import { todayISO, weekdayName } from '../lib/date.js'

export default function Today({ onStart, onGoFood }) {
  const todayWorkout = WEEKDAY_MAP[new Date().getDay()]
  const today = todayISO()

  const data = useLiveQuery(async () => {
    const goal = await getSetting('proteinGoal')
    const logs = await db.foodLogs.where('date').equals(today).toArray()
    const protein = logs.reduce((s, l) => s + l.protein, 0)
    const lastWeight = await db.weights.orderBy('date').last()
    // sessão aberta hoje (para retomar)
    const open = await db.sessions.where('status').equals('open').first()
    return { goal, protein, lastWeight, open }
  }, [today], null)

  async function start(workout) {
    // retoma sessão aberta, ou cria nova
    let open = await db.sessions.where('status').equals('open').first()
    if (!open) {
      const id = await db.sessions.add({
        date: today, workout, status: 'open', startedAt: Date.now(),
      })
      open = { id }
    }
    onStart(open.id)
  }

  if (!data) return <div className="screen"><div className="empty">Carregando…</div></div>

  const pct = data.goal ? Math.min(100, Math.round((data.protein / data.goal) * 100)) : 0
  const remaining = Math.max(0, Math.round(data.goal - data.protein))

  return (
    <div className="screen">
      <div className="screen-title">{weekdayName()} · Hoje</div>

      {/* Treino do dia */}
      <div className="card">
        {todayWorkout ? (
          <>
            <div className="row between">
              <div>
                <div className="muted small">Treino {todayWorkout}</div>
                <div className="big-num">{WORKOUT_NAMES[todayWorkout]}</div>
              </div>
              <span className="pill">6× / semana</span>
            </div>
            <div style={{ height: 14 }} />
            <button className="btn primary" onClick={() => start(todayWorkout)}>
              {data.open ? '▶ Retomar treino' : '▶ Começar'}
            </button>
          </>
        ) : (
          <>
            <div className="muted small">Domingo</div>
            <div className="big-num">Descanso</div>
            <div className="muted small" style={{ marginTop: 6 }}>
              Dia de folga. Se quiser treinar mesmo assim, escolha abaixo.
            </div>
            <div style={{ height: 12 }} />
            <div className="chip-row">
              {['A', 'B', 'C'].map((w) => (
                <button key={w} className="btn sm ghost" onClick={() => start(w)}>
                  {w} · {WORKOUT_NAMES[w]}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Barra de proteína */}
      <div className="card" onClick={onGoFood} role="button">
        <div className="row between" style={{ marginBottom: 8 }}>
          <div className="muted small">Proteína hoje</div>
          <div className="small">
            <b className={pct >= 100 ? 'accent' : ''}>{Math.round(data.protein)}</b>
            <span className="muted"> / {data.goal} g</span>
          </div>
        </div>
        <div className={`pbar ${pct >= 100 ? 'done' : ''}`}>
          <span style={{ width: pct + '%' }} />
        </div>
        <div className="tiny muted" style={{ marginTop: 8 }}>
          {remaining > 0 ? `Faltam ${remaining} g — toque para registrar` : 'Meta batida ✓'}
        </div>
      </div>

      {/* Peso da semana */}
      <div className="card">
        <div className="row between">
          <div className="muted small">Peso corporal</div>
          {data.lastWeight ? (
            <div><b className="big-num" style={{ fontSize: 26 }}>{data.lastWeight.kg}</b> <span className="unit">kg</span></div>
          ) : (
            <div className="muted small">registre em Progresso</div>
          )}
        </div>
      </div>
    </div>
  )
}
