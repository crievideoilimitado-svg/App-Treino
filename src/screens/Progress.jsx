import React, { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting, setSetting } from '../db/db.js'
import { LineChart, BarChart } from '../components/Charts.jsx'
import { Stepper } from '../components/Stepper.jsx'
import { movingAverage, weeklyVolumeByMuscle, personalRecords } from '../lib/stats.js'
import { e1rm } from '../lib/progression.js'
import { todayISO, fmtShort, weekStartISO } from '../lib/date.js'

export default function Progress() {
  const [exId, setExId] = useState(null)
  const [showWeight, setShowWeight] = useState(false)

  const data = useLiveQuery(async () => {
    const exercises = await db.exercises.toArray()
    const sessions = await db.sessions.where('status').equals('done').toArray()
    const sessById = new Map(sessions.map((s) => [s.id, s]))
    const sets = await db.sets.toArray()
    const weights = await db.weights.orderBy('date').toArray()
    const photos = await db.photos.orderBy('date').toArray()
    return { exercises, sessById, sets, weights, photos }
  }, [], null)

  if (!data) return <div className="screen"><div className="empty">Carregando…</div></div>
  const { exercises, sessById, sets, weights, photos } = data

  // Junta sets com data + músculo
  const setsMeta = sets
    .map((s) => {
      const sess = sessById.get(s.sessionId)
      const ex = exercises.find((e) => e.id === s.exerciseId)
      return sess && ex ? { ...s, date: sess.date, muscle: ex.muscle, exName: ex.name } : null
    })
    .filter(Boolean)

  // ---- Peso corporal (linha + média móvel 7d) ----
  const wPoints = weights.map((w) => ({ x: fmtShort(w.date), y: w.kg }))
  const wAvg = movingAverage(weights.map((w) => ({ x: fmtShort(w.date), y: w.kg })), 7)

  // ---- Carga por exercício ----
  const selectedEx = exId || (exercises[0] && exercises[0].id)
  const exSets = setsMeta.filter((s) => s.exerciseId === selectedEx)
  // agrupa por data -> top weight do dia
  const byDate = {}
  for (const s of exSets) byDate[s.date] = Math.max(byDate[s.date] || 0, s.weight || 0)
  const loadPoints = Object.keys(byDate).sort().map((d) => ({ x: fmtShort(d), y: byDate[d] }))

  // ---- Volume semanal por grupo (semana atual) ----
  const volMap = weeklyVolumeByMuscle(setsMeta)
  const thisWeek = weekStartISO()
  const weekVol = volMap[thisWeek] || {}
  const volData = Object.entries(weekVol)
    .map(([muscle, v]) => ({ label: muscle.slice(0, 4), value: Math.round(v) }))
    .sort((a, b) => b.value - a.value)

  // ---- Recordes ----
  const byExercise = new Map()
  for (const s of setsMeta) {
    if (!byExercise.has(s.exerciseId)) byExercise.set(s.exerciseId, { name: s.exName, sets: [] })
    byExercise.get(s.exerciseId).sets.push(s)
  }
  const prs = personalRecords(byExercise)

  return (
    <div className="screen">
      <div className="screen-title">Progresso</div>

      {/* Peso corporal */}
      <div className="card">
        <div className="row between">
          <div className="muted small">Peso corporal · média 7d</div>
          <button className="btn sm" onClick={() => setShowWeight(true)}>+ registrar</button>
        </div>
        <div style={{ marginTop: 10 }}>
          {weights.length > 0 ? (
            <LineChart
              series={[
                { points: wPoints, color: '#4a4a4a', dashed: true },
                { points: wAvg, color: '#b8ff2f' },
              ]}
              format={(v) => v + ''}
            />
          ) : <div className="empty small">Registre seu peso para ver a evolução.</div>}
        </div>
      </div>

      {/* Carga por exercício */}
      <div className="card">
        <div className="muted small" style={{ marginBottom: 8 }}>Evolução de carga</div>
        <select className="field" value={selectedEx || ''} onChange={(e) => setExId(Number(e.target.value))}>
          {exercises.map((ex) => (
            <option key={ex.id} value={ex.id}>{ex.name}</option>
          ))}
        </select>
        <div style={{ marginTop: 12 }}>
          <LineChart series={[{ points: loadPoints, color: '#b8ff2f' }]} format={(v) => v + ''} />
        </div>
      </div>

      {/* Volume semanal por grupo */}
      <div className="card">
        <div className="muted small" style={{ marginBottom: 8 }}>Volume desta semana por grupo (reps × carga)</div>
        <BarChart data={volData} format={(v) => v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v} />
      </div>

      {/* Recordes pessoais */}
      <div className="section-title">Recordes pessoais</div>
      {prs.length === 0 ? (
        <div className="empty small">Sem recordes ainda — registre um treino.</div>
      ) : prs.slice(0, 12).map((p) => (
        <div key={p.id} className="card tap">
          <div className="grow truncate">{p.name}</div>
          <div style={{ textAlign: 'right' }}>
            <div><b className="big-num" style={{ fontSize: 22 }}>{fmt(p.maxW)}</b> <span className="unit">kg × {p.maxWReps}</span></div>
            <div className="tiny muted">e1RM {Math.round(p.e1rm)} kg</div>
          </div>
        </div>
      ))}

      {/* Fotos de progresso */}
      <PhotoSection photos={photos} />

      {showWeight && <WeightSheet onClose={() => setShowWeight(false)} />}
    </div>
  )
}

function WeightSheet({ onClose }) {
  const [kg, setKg] = useState(64)
  React.useEffect(() => { getSetting('bodyWeight').then((v) => setKg(v || 64)) }, [])
  async function save() {
    const date = todayISO()
    const existing = await db.weights.where('date').equals(date).first()
    if (existing) await db.weights.update(existing.id, { kg })
    else await db.weights.add({ date, kg })
    await setSetting('bodyWeight', kg)
    onClose()
  }
  return (
    <SheetWrap title="Registrar peso" onClose={onClose}>
      <Stepper label="kg" value={kg} onChange={setKg} step={0.1} min={30} max={200} decimals={1} />
      <div style={{ height: 14 }} />
      <button className="btn primary" onClick={save}>Salvar</button>
    </SheetWrap>
  )
}

function PhotoSection({ photos }) {
  async function addPhoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await downscale(file, 900)
    await db.photos.add({ date: todayISO(), dataUrl })
    e.target.value = ''
  }
  async function del(id) { await db.photos.delete(id) }

  const first = photos[0]
  const last = photos[photos.length - 1]

  return (
    <>
      <div className="section-title">Fotos de progresso · 1 por mês</div>
      {photos.length >= 2 && (
        <div className="card">
          <div className="row" style={{ gap: 8, alignItems: 'stretch' }}>
            <ComparePhoto label="Primeira" photo={first} />
            <ComparePhoto label="Atual" photo={last} />
          </div>
        </div>
      )}
      <label className="btn" style={{ marginBottom: 12 }}>
        📷 Adicionar foto do mês
        <input type="file" accept="image/*" capture="environment" onChange={addPhoto} style={{ display: 'none' }} />
      </label>
      {photos.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6 }}>
          {[...photos].reverse().map((p) => (
            <div key={p.id} style={{ position: 'relative' }}>
              <img src={p.dataUrl} alt={p.date} style={{ width: '100%', borderRadius: 8, aspectRatio: '3/4', objectFit: 'cover' }} />
              <button onClick={() => del(p.id)} className="tiny" style={{
                position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,.6)', border: 'none',
                color: '#fff', borderRadius: 6, width: 22, height: 22,
              }}>×</button>
              <div className="tiny muted center">{fmtShort(p.date)}</div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

function ComparePhoto({ label, photo }) {
  return (
    <div className="grow">
      <div className="tiny muted center" style={{ marginBottom: 4 }}>{label} · {fmtShort(photo.date)}</div>
      <img src={photo.dataUrl} alt={label} style={{ width: '100%', borderRadius: 10, aspectRatio: '3/4', objectFit: 'cover' }} />
    </div>
  )
}

// Reduz a imagem para não estourar o IndexedDB.
function downscale(file, maxW) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width)
      const c = document.createElement('canvas')
      c.width = img.width * scale
      c.height = img.height * scale
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      resolve(c.toDataURL('image/jpeg', 0.8))
    }
    img.src = URL.createObjectURL(file)
  })
}

function SheetWrap({ title, children, onClose }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div onClick={(e) => e.stopPropagation()} className="fade" style={{ background: 'var(--surface)', borderTopLeftRadius: 20, borderTopRightRadius: 20, borderTop: '1px solid var(--line)', padding: 20, width: '100%', maxWidth: 640, paddingBottom: 'calc(24px + env(safe-area-inset-bottom,0px))' }}>
        <div className="row between" style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 700, fontSize: 18 }}>{title}</div>
          <button className="link" onClick={onClose}>fechar</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function fmt(n) { return Number.isInteger(n) ? n : (Math.round(n * 10) / 10).toString().replace('.', ',') }
