import React, { useState, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting, setSetting } from '../db/db.js'
import { WORKOUT_NAMES } from '../data/workouts.js'
import { Stepper } from '../components/Stepper.jsx'
import { downloadBackup, importBackup } from '../lib/backup.js'

export default function Settings() {
  const settings = useLiveQuery(async () => ({
    proteinGoal: await getSetting('proteinGoal'),
    aiApiKey: await getSetting('aiApiKey'),
    aiModel: await getSetting('aiModel'),
  }), [])
  const exercises = useLiveQuery(() => db.exercises.orderBy('order').toArray(), [])
  const [msg, setMsg] = useState(null)
  const fileRef = useRef(null)

  if (!settings || !exercises) return <div className="screen"><div className="empty">Carregando…</div></div>

  async function onImport(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const json = JSON.parse(await file.text())
      await importBackup(json)
      setMsg('Backup importado ✓ — recarregando…')
      setTimeout(() => location.reload(), 800)
    } catch (err) {
      setMsg('Erro: ' + err.message)
    }
    e.target.value = ''
  }

  const byWorkout = { A: [], B: [], C: [] }
  for (const ex of exercises) byWorkout[ex.workout]?.push(ex)

  return (
    <div className="screen">
      <div className="screen-title">Ajustes</div>

      {/* Meta de proteína */}
      <div className="card">
        <div className="muted small" style={{ marginBottom: 10 }}>Meta de proteína (g/dia)</div>
        <Stepper label="g / dia" value={settings.proteinGoal} step={2}
          onChange={(v) => setSetting('proteinGoal', v)} min={40} max={400} />
      </div>

      {/* IA */}
      <div className="section-title">Inteligência (Claude API)</div>
      <div className="card">
        <div className="muted small" style={{ marginBottom: 6 }}>Chave da API da Anthropic</div>
        <input className="field" type="password" placeholder="sk-ant-..." defaultValue={settings.aiApiKey}
          onBlur={(e) => setSetting('aiApiKey', e.target.value.trim())} />
        <div className="tiny muted" style={{ margin: '8px 0 14px' }}>
          Guardada só neste aparelho. Necessária para a Revisão semanal e o chat.
        </div>
        <div className="muted small" style={{ marginBottom: 6 }}>Modelo</div>
        <select className="field" value={settings.aiModel} onChange={(e) => setSetting('aiModel', e.target.value)}>
          <option value="claude-haiku-4-5-20251001">Haiku 4.5 — mais barato</option>
          <option value="claude-sonnet-5">Sonnet 5 — equilíbrio (recomendado)</option>
          <option value="claude-opus-4-8">Opus 4.8 — mais capaz</option>
        </select>
      </div>

      {/* Editar exercícios da divisão */}
      <div className="section-title">Exercícios da divisão</div>
      {['A', 'B', 'C'].map((w) => (
        <div key={w} className="card">
          <div className="muted small" style={{ marginBottom: 8 }}>Treino {w} · {WORKOUT_NAMES[w]}</div>
          {byWorkout[w].map((ex) => (
            <ExerciseEditor key={ex.id} ex={ex} />
          ))}
        </div>
      ))}

      {/* Backup */}
      <div className="section-title">Backup</div>
      <div className="card">
        <button className="btn" onClick={async () => { await downloadBackup(); setMsg('Backup exportado ✓') }}>
          ⬇ Exportar dados (JSON)
        </button>
        <div style={{ height: 10 }} />
        <button className="btn ghost" onClick={() => fileRef.current?.click()}>⬆ Importar backup</button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={onImport} style={{ display: 'none' }} />
        {msg && <div className="notice info" style={{ marginTop: 12 }}>{msg}</div>}
      </div>

      {/* Zona de perigo */}
      <div className="card">
        <button className="btn danger" onClick={async () => {
          if (confirm('Apagar TODO o histórico de treinos, comida, peso e fotos? Isto não pode ser desfeito.')) {
            await Promise.all([db.sessions.clear(), db.sets.clear(), db.foodLogs.clear(), db.weights.clear(), db.photos.clear(), db.reviews.clear(), db.chats.clear()])
            setMsg('Histórico apagado.')
          }
        }}>Apagar histórico</button>
      </div>

      {/* Limites (spec §10) */}
      <div className="notice info" style={{ marginTop: 8 }}>
        Este app organiza dados e sugere progressão de carga. Ele não vê sua execução,
        não corrige técnica e não substitui um profissional de educação física ou nutrição.
      </div>
    </div>
  )
}

function ExerciseEditor({ ex }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(ex.name)
  const [sets, setSets] = useState(ex.sets)
  const [repMin, setRepMin] = useState(ex.repMin)
  const [repMax, setRepMax] = useState(ex.repMax)

  async function save() {
    await db.exercises.update(ex.id, { name, sets, repMin, repMax })
    setOpen(false)
  }

  return (
    <div style={{ borderTop: '1px solid var(--line)', paddingTop: 8, marginTop: 8 }}>
      <div className="row between" onClick={() => setOpen(!open)}>
        <div className="grow truncate">{ex.order}. {name}</div>
        <span className="tiny muted">{sets}×{repMin}-{repMax} {open ? '▲' : '▼'}</span>
      </div>
      {open && (
        <div className="fade" style={{ marginTop: 10 }}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
          <div style={{ height: 10 }} />
          <div className="row" style={{ gap: 8 }}>
            <div className="grow"><Stepper label="séries" value={sets} onChange={setSets} min={1} max={8} /></div>
            <div className="grow"><Stepper label="rep mín" value={repMin} onChange={setRepMin} min={1} max={30} /></div>
            <div className="grow"><Stepper label="rep máx" value={repMax} onChange={setRepMax} min={repMin} max={30} /></div>
          </div>
          <div style={{ height: 10 }} />
          <button className="btn sm primary" onClick={save}>Salvar exercício</button>
        </div>
      )}
    </div>
  )
}
