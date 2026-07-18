import React, { useState, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting } from '../db/db.js'
import { PTS_WARNING } from '../data/foods.js'
import { todayISO } from '../lib/date.js'
import { generateClosers } from '../lib/closer.js'
import { Stepper } from '../components/Stepper.jsx'

export default function Food() {
  const today = todayISO()
  const [qtyFood, setQtyFood] = useState(null) // alimento em ajuste de quantidade
  const [showCloser, setShowCloser] = useState(false)

  const data = useLiveQuery(async () => {
    const goal = await getSetting('proteinGoal')
    const foods = await db.foods.toArray()
    const logsToday = await db.foodLogs.where('date').equals(today).toArray()
    const allLogs = await db.foodLogs.toArray()
    // contagem de uso por alimento (para favoritos)
    const counts = {}
    for (const l of allLogs) counts[l.foodId] = (counts[l.foodId] || 0) + 1
    return { goal, foods, logsToday, counts }
  }, [today], null)

  if (!data) return <div className="screen"><div className="empty">Carregando…</div></div>

  const { goal, foods, logsToday, counts } = data
  const total = logsToday.reduce((s, l) => s + l.protein, 0)
  const pct = goal ? Math.min(100, Math.round((total / goal) * 100)) : 0
  const remaining = Math.max(0, Math.round(goal - total))

  const foodById = new Map(foods.map((f) => [f.id, f]))
  // Favoritos = 6 mais registrados (spec §4.4)
  const favIds = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => Number(id))
  const favorites = favIds.map((id) => foodById.get(id)).filter(Boolean)
  const rest = foods.filter((f) => !favIds.includes(f.id))

  async function addPortion(food, qty = 1) {
    await db.foodLogs.add({
      date: today, foodId: food.id, name: food.name,
      protein: Math.round(food.protein * qty * 10) / 10, qty, ts: Date.now(),
    })
  }
  async function undo(logId) { await db.foodLogs.delete(logId) }

  return (
    <div className="screen">
      <div className="screen-title">Comida · Proteína</div>

      {/* Meta / progresso */}
      <div className="card">
        <div className="row between" style={{ alignItems: 'flex-end', marginBottom: 10 }}>
          <div>
            <span className={`hero-num ${pct >= 100 ? 'up' : ''}`}>{Math.round(total)}</span>
            <span className="unit"> / {goal} g</span>
          </div>
          <div className="tiny muted">{remaining > 0 ? `faltam ${remaining} g` : 'meta batida ✓'}</div>
        </div>
        <div className={`pbar ${pct >= 100 ? 'done' : ''}`}><span style={{ width: pct + '%' }} /></div>
        <div style={{ height: 12 }} />
        <button className="btn" onClick={() => setShowCloser(true)} disabled={remaining <= 0}>
          {remaining > 0 ? `Faltam ${remaining} g — o que como?` : 'Meta batida hoje 🎯'}
        </button>
      </div>

      {/* Favoritos */}
      {favorites.length > 0 && (
        <>
          <div className="section-title">Favoritos</div>
          <div className="food-grid">
            {favorites.map((f) => (
              <FoodButton key={f.id} food={f} onTap={() => addPortion(f)} onLong={() => setQtyFood(f)} />
            ))}
          </div>
        </>
      )}

      {/* Todos os alimentos */}
      <div className="section-title">Alimentos</div>
      <div className="food-grid">
        {rest.map((f) => (
          <FoodButton key={f.id} food={f} onTap={() => addPortion(f)} onLong={() => setQtyFood(f)} />
        ))}
      </div>

      {/* Histórico do dia */}
      <div className="section-title">Hoje</div>
      {logsToday.length === 0 ? (
        <div className="empty small">Nada registrado ainda.</div>
      ) : (
        [...logsToday].reverse().map((l) => (
          <div key={l.id} className="card tap">
            <div className="grow">
              <div style={{ fontWeight: 600 }}>{l.name}</div>
              <div className="tiny muted">{l.qty > 1 ? `${l.qty} porções · ` : ''}{l.protein} g</div>
            </div>
            <button className="link" onClick={() => undo(l.id)}>desfazer</button>
          </div>
        ))
      )}

      {/* Ajuste de quantidade (toque longo) */}
      {qtyFood && (
        <QtySheet food={qtyFood} onClose={() => setQtyFood(null)} onConfirm={(q) => { addPortion(qtyFood, q); setQtyFood(null) }} />
      )}

      {/* Fechador de meta */}
      {showCloser && (
        <CloserSheet remaining={remaining} foods={foods}
          onClose={() => setShowCloser(false)}
          onPick={(combo) => { registerCombo(combo, foods, today); setShowCloser(false) }} />
      )}
    </div>
  )
}

async function registerCombo(combo, foods, today) {
  // registra cada item da combinação exatamente como foi sugerido
  for (const item of combo.items) {
    const food = foods.find((f) => f.name === item.name)
    if (!food) continue
    await db.foodLogs.add({
      date: today, foodId: food.id, name: food.name,
      protein: Math.round(food.protein * item.qty * 10) / 10, qty: item.qty, ts: Date.now(),
    })
  }
}

function FoodButton({ food, onTap, onLong }) {
  const timer = useRef(null)
  const longFired = useRef(false)
  const start = () => {
    longFired.current = false
    timer.current = setTimeout(() => { longFired.current = true; onLong() }, 450)
  }
  const end = () => {
    clearTimeout(timer.current)
    if (!longFired.current) onTap()
  }
  const cancel = () => clearTimeout(timer.current)
  return (
    <button
      className={`food-btn ${food.barato ? 'barato' : ''}`}
      onPointerDown={start} onPointerUp={end} onPointerLeave={cancel} onContextMenu={(e) => e.preventDefault()}
    >
      <span className="fn">{food.name.replace(/ \(.*\)/, '')}</span>
      <span className="fp">{fmt(food.protein)} g</span>
      <span className="tiny muted">{food.portion.replace('1 ', '')}</span>
    </button>
  )
}

function QtySheet({ food, onClose, onConfirm }) {
  const [q, setQ] = useState(1)
  return (
    <Sheet onClose={onClose} title={food.name}>
      {food.pts && <div className="notice">⚠️ <b>{PTS_WARNING}</b></div>}
      <div className="muted small" style={{ marginBottom: 12 }}>
        {fmt(food.protein)} g de proteína por {food.portion}
      </div>
      <Stepper label="porções" value={q} onChange={setQ} step={1} min={1} max={20} />
      <div className="big-num accent center" style={{ margin: '14px 0' }}>{fmt(food.protein * q)} g</div>
      <button className="btn primary" onClick={() => onConfirm(q)}>Registrar</button>
    </Sheet>
  )
}

function CloserSheet({ remaining, foods, onClose, onPick }) {
  const combos = generateClosers(remaining, foods)
  return (
    <Sheet onClose={onClose} title={`Faltam ${remaining} g`}>
      <div className="muted small" style={{ marginBottom: 12 }}>Toque para registrar direto:</div>
      {combos.map((c) => (
        <button key={c.key} className="card tap" style={{ width: '100%', textAlign: 'left' }} onClick={() => onPick(c)}>
          <div className="grow">
            <div style={{ fontWeight: 600 }}>{c.parts.join(' + ')}</div>
            <div className="tiny muted">{c.total} g de proteína</div>
          </div>
          <span className="accent">+</span>
        </button>
      ))}
    </Sheet>
  )
}

function Sheet({ title, children, onClose }) {
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 40,
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
    }}>
      <div onClick={(e) => e.stopPropagation()} className="fade" style={{
        background: 'var(--surface)', borderTopLeftRadius: 20, borderTopRightRadius: 20,
        borderTop: '1px solid var(--line)', padding: 20, width: '100%', maxWidth: 640,
        paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))', maxHeight: '85vh', overflowY: 'auto',
      }}>
        <div className="row between" style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 700, fontSize: 18 }}>{title}</div>
          <button className="link" onClick={onClose}>fechar</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function fmt(n) {
  return Number.isInteger(n) ? n : (Math.round(n * 10) / 10).toString().replace('.', ',')
}
