// Smoke test da lógica pura (sem navegador).
import assert from 'node:assert'
import { computeTarget, e1rm, isStagnant } from '../src/lib/progression.js'
import { generateClosers } from '../src/lib/closer.js'
import { movingAverage } from '../src/lib/stats.js'
import { DEFAULT_FOODS } from '../src/data/foods.js'

let pass = 0
const ok = (name, cond) => { assert.ok(cond, name); console.log('ok  ' + name); pass++ }

// e1RM
ok('e1rm 100x10 ~133', Math.abs(e1rm(100, 10) - 133.33) < 0.1)

// Progressão: subir carga quando bate o topo com RIR<=1
const ex = { repMin: 8, repMax: 12, increment: 2.5, type: 'torso' }
const up = computeTarget(ex, [[{ weight: 20, reps: 12, rir: 1 }, { weight: 20, reps: 12, rir: 0 }]])
ok('progrediu -> +2.5kg', up.progressed && up.targetWeight === 22.5 && up.targetReps === 8)

// Progressão: manter carga e somar 1 rep
const hold = computeTarget(ex, [[{ weight: 20, reps: 10, rir: 2 }, { weight: 20, reps: 9, rir: 1 }]])
ok('manter -> +1 rep', !hold.progressed && hold.targetWeight === 20 && hold.targetReps === 10)

// Primeira vez
const first = computeTarget(ex, [])
ok('sem histórico', first.hasHistory === false && first.targetWeight === null)

// Estagnação: 3 sessões sem melhora
const stag = isStagnant([
  [{ weight: 20, reps: 10 }],
  [{ weight: 20, reps: 10 }],
  [{ weight: 20, reps: 10 }],
])
ok('estagnado com 3 iguais', stag === true)
const notStag = isStagnant([
  [{ weight: 22, reps: 10 }],
  [{ weight: 20, reps: 10 }],
  [{ weight: 20, reps: 10 }],
])
ok('não estagnado se subiu', notStag === false)

// Fechador de meta: totais consistentes com os itens
const combos = generateClosers(38, DEFAULT_FOODS)
ok('gera combos', combos.length >= 3)
for (const c of combos) {
  const sum = c.items.reduce((s, it) => {
    const f = DEFAULT_FOODS.find((x) => x.name === it.name)
    return s + f.protein * it.qty
  }, 0)
  ok(`combo total bate (${c.parts.join(' + ')})`, Math.abs(Math.round(sum) - c.total) <= 1)
}

// Média móvel
const ma = movingAverage([{ x: 'a', y: 10 }, { x: 'b', y: 20 }], 7)
ok('média móvel', ma[1].y === 15)

console.log(`\n${pass} testes passaram.`)
