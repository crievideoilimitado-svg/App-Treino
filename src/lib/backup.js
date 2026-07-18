import { db } from '../db/db.js'

const TABLES = ['exercises', 'foods', 'settings', 'sessions', 'sets', 'foodLogs', 'weights', 'photos', 'reviews', 'chats']

// Exporta tudo para um objeto JSON (spec §2).
export async function exportBackup() {
  const data = { app: 'treino_proteina', version: 1, exportedAt: new Date().toISOString(), tables: {} }
  for (const t of TABLES) data.tables[t] = await db[t].toArray()
  return data
}

export async function downloadBackup() {
  const data = await exportBackup()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `treino-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

// Importa substituindo todo o conteúdo.
export async function importBackup(json) {
  if (!json || json.app !== 'treino_proteina' || !json.tables) {
    throw new Error('Arquivo de backup inválido.')
  }
  await db.transaction('rw', TABLES.map((t) => db[t]), async () => {
    for (const t of TABLES) {
      if (!json.tables[t]) continue
      await db[t].clear()
      if (json.tables[t].length) await db[t].bulkAdd(json.tables[t])
    }
  })
}
