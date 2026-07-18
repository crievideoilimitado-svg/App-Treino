// Helpers de data. Datas de dia usam formato ISO local "YYYY-MM-DD".
export function todayISO(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Segunda-feira da semana de uma data (início da semana de treino).
export function weekStartISO(d = new Date()) {
  const date = new Date(d)
  const day = date.getDay() // 0 dom .. 6 sáb
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  return todayISO(date)
}

export function daysAgoISO(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return todayISO(d)
}

export function fmtShort(iso) {
  const d = parseISO(iso)
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

export function fmtLong(iso) {
  const d = parseISO(iso)
  return d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })
}

const WD = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export function weekdayName(d = new Date()) {
  return WD[d.getDay()]
}
