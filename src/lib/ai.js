// Camada de IA (spec §6). Chamadas diretas à API da Anthropic a partir do
// navegador, usando a chave do próprio usuário guardada localmente.
import { db, getSetting } from '../db/db.js'
import { daysAgoISO, weekStartISO, todayISO } from './date.js'
import { loadExerciseHistory, isStagnant, e1rm } from './progression.js'

const SYSTEM_PROMPT = `Você é o treinador do app pessoal de musculação deste usuário.
Regras (obrigatórias):
- Seja direto, sem enrolação e sem otimismo forçado. Se o dado mostra estagnação, diga que estagnou.
- Fale APENAS sobre os dados reais deste usuário que estão no contexto — não dê treino genérico.
- Nunca prometa prazo de resultado ("em X semanas você...").
- Nunca dê conselho médico. Em qualquer sinal de dor ou lesão, oriente procurar um profissional.
- Contexto do usuário: homem, 64 kg, treina 6x/semana, sem cardio. Prioridade 1 = peitoral. Também quer reduzir gordura abdominal. Meta de proteína = 128 g/dia.
- Respostas curtas e acionáveis. Português do Brasil.`

// Monta o resumo estruturado da última semana (para a revisão semanal).
export async function buildWeeklySummary() {
  const since = daysAgoISO(7)
  const proteinGoal = await getSetting('proteinGoal')

  const exercises = await db.exercises.toArray()
  const exById = new Map(exercises.map((e) => [e.id, e]))
  const sessions = (await db.sessions.where('status').equals('done').toArray())
    .filter((s) => s.date >= since)
  const sessionIds = new Set(sessions.map((s) => s.id))
  const sets = (await db.sets.toArray()).filter((s) => sessionIds.has(s.sessionId))

  // Volume por grupo e carga por exercício
  const volume = {}
  const perExercise = {}
  for (const s of sets) {
    const ex = exById.get(s.exerciseId)
    if (!ex) continue
    volume[ex.muscle] = (volume[ex.muscle] || 0) + (s.reps || 0) * (s.weight || 0)
    if (!perExercise[ex.name]) perExercise[ex.name] = { topWeight: 0, sets: 0 }
    perExercise[ex.name].topWeight = Math.max(perExercise[ex.name].topWeight, s.weight || 0)
    perExercise[ex.name].sets += 1
  }

  // Estagnação por exercício
  const stagnant = []
  for (const ex of exercises) {
    const hist = await loadExerciseHistory(ex.id)
    if (hist.length >= 3 && isStagnant(hist.map((h) => h.sets))) stagnant.push(ex.name)
  }

  // Proteína média da semana
  const logs = (await db.foodLogs.toArray()).filter((l) => l.date >= since)
  const byDay = {}
  for (const l of logs) byDay[l.date] = (byDay[l.date] || 0) + l.protein
  const days = Object.keys(byDay)
  const proteinAvg = days.length ? Math.round(days.reduce((s, d) => s + byDay[d], 0) / days.length) : 0

  // Peso corporal (últimos registros)
  const weights = (await db.weights.orderBy('date').toArray()).slice(-4)

  return {
    periodo: `${since} a ${todayISO()}`,
    sessoesTreinadas: sessions.length,
    volumePorGrupo: volume,
    cargaPorExercicio: perExercise,
    exerciciosEstagnados: stagnant,
    proteinaMediaDia: proteinAvg,
    proteinaMeta: proteinGoal,
    proteinaAbaixoDaMeta: proteinAvg < proteinGoal,
    pesoCorporal: weights.map((w) => ({ data: w.date, kg: w.kg })),
  }
}

// Contexto dos últimos 30 dias para a pergunta livre (spec §6.2).
export async function build30dContext() {
  const since = daysAgoISO(30)
  const exercises = await db.exercises.toArray()
  const exById = new Map(exercises.map((e) => [e.id, e]))
  const sessions = (await db.sessions.where('status').equals('done').toArray())
    .filter((s) => s.date >= since)
  const sessionIds = new Set(sessions.map((s) => s.id))
  const sets = (await db.sets.toArray()).filter((s) => sessionIds.has(s.sessionId))

  const perExercise = {}
  for (const s of sets) {
    const ex = exById.get(s.exerciseId)
    if (!ex) continue
    if (!perExercise[ex.name]) perExercise[ex.name] = []
    perExercise[ex.name].push({ data: sessions.find((se) => se.id === s.sessionId)?.date, kg: s.weight, reps: s.reps, rir: s.rir })
  }
  const logs = (await db.foodLogs.toArray()).filter((l) => l.date >= since)
  const byDay = {}
  for (const l of logs) byDay[l.date] = (byDay[l.date] || 0) + l.protein
  const proteinGoal = await getSetting('proteinGoal')
  const weights = (await db.weights.orderBy('date').toArray()).filter((w) => w.date >= since)

  return {
    periodo: `últimos 30 dias`,
    sessoes: sessions.length,
    exercicios: perExercise,
    proteinaPorDia: byDay,
    proteinaMeta: proteinGoal,
    peso: weights.map((w) => ({ data: w.date, kg: w.kg })),
  }
}

// Chamada à Messages API. Lança erro legível se faltar chave.
export async function callClaude(messages, { maxTokens = 1024 } = {}) {
  const apiKey = await getSetting('aiApiKey')
  const model = (await getSetting('aiModel')) || 'claude-sonnet-5'
  if (!apiKey) throw new Error('Sem chave da API. Configure em Ajustes.')

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      // App local single-user: chamada direta do navegador com a chave do dono.
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system: SYSTEM_PROMPT,
      messages,
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`API ${res.status}: ${t.slice(0, 300)}`)
  }
  const data = await res.json()
  return data.content?.map((b) => b.text).join('\n').trim() || '(resposta vazia)'
}

export async function weeklyReview() {
  const summary = await buildWeeklySummary()
  const text = await callClaude([
    {
      role: 'user',
      content:
        'Aqui está o resumo real da minha última semana em JSON. Faça a revisão semanal:\n' +
        '1) O que progrediu e o que travou.\n' +
        '2) Um ajuste concreto para a semana seguinte.\n' +
        '3) Se a proteína ficou abaixo da meta, aponte como causa provável de estagnação.\n\n' +
        '```json\n' + JSON.stringify(summary, null, 2) + '\n```',
    },
  ], { maxTokens: 900 })
  return { text, summary }
}

export async function freeQuestion(question, history = []) {
  const ctx = await build30dContext()
  const messages = [
    ...history,
    {
      role: 'user',
      content:
        `Contexto real dos meus ${ctx.periodo} (JSON):\n\`\`\`json\n` +
        JSON.stringify(ctx, null, 2) +
        `\n\`\`\`\n\nMinha pergunta: ${question}`,
    },
  ]
  return await callClaude(messages, { maxTokens: 800 })
}
