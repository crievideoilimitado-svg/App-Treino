import Dexie from 'dexie'
import { DEFAULT_EXERCISES } from '../data/workouts.js'
import { DEFAULT_FOODS } from '../data/foods.js'

// Banco 100% local (IndexedDB). Nenhum dado sai do aparelho.
export const db = new Dexie('treino_proteina')

db.version(1).stores({
  // Configuração e catálogo
  exercises:  '++id, workout, order, muscle',
  foods:      '++id, name, barato',
  settings:   'key',

  // Treino
  sessions:   '++id, date, workout, status',
  sets:       '++id, sessionId, exerciseId, ts',

  // Proteína
  foodLogs:   '++id, date, foodId, ts',

  // Corpo
  weights:    '++id, date',
  photos:     '++id, date',

  // IA
  reviews:    '++id, weekStart',
  chats:      '++id, ts',
})

export const DEFAULT_SETTINGS = {
  proteinGoal: 128,
  bodyWeight: 64,
  aiApiKey: '',
  aiModel: 'claude-sonnet-5',
}

// Semeia catálogo e settings na primeira execução. Idempotente.
export async function ensureSeed() {
  await db.open()
  const exCount = await db.exercises.count()
  if (exCount === 0) {
    await db.exercises.bulkAdd(DEFAULT_EXERCISES.map((e) => ({ ...e })))
  }
  const foodCount = await db.foods.count()
  if (foodCount === 0) {
    await db.foods.bulkAdd(DEFAULT_FOODS.map((f) => ({ ...f })))
  }
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    const existing = await db.settings.get(key)
    if (!existing) await db.settings.put({ key, value })
  }
}

export async function getSetting(key) {
  const row = await db.settings.get(key)
  return row ? row.value : DEFAULT_SETTINGS[key]
}

export async function setSetting(key, value) {
  await db.settings.put({ key, value })
}
