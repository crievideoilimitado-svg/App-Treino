// Fechador de meta (spec §4.5): "Faltam X g — o que como?"
// Gera combinações de alimentos baratos que cobrem o que falta.
//
// Uma combinação é uma lista de [food, qty], onde qty = nº de porções-padrão
// do alimento. O total e o registro usam sempre food.protein * qty, então o
// que é sugerido é exatamente o que entra no diário.

function shortName(food) {
  return food.name.replace(/ \(.*\)/, '')
}

function qtyStr(qty) {
  return Number.isInteger(qty) ? String(qty) : qty.toFixed(1).replace('.', ',')
}

function partLabel(food, qty) {
  return `${qtyStr(qty)}× ${shortName(food)} (${food.portion})`
}

// Arredonda para 0,5 porção (meias porções fazem sentido p/ carnes de 100 g).
function roundHalf(n) {
  return Math.max(0.5, Math.round(n * 2) / 2)
}

export function generateClosers(remaining, foods) {
  if (remaining <= 0) return []
  const barato = foods.filter((f) => f.barato && f.protein > 0)
  const byName = (n) => barato.find((f) => f.name === n)

  const ovo = byName('Ovo')
  const leite = byName('Leite integral')
  const sardinha = byName('Sardinha em lata')
  const sobrecoxa = byName('Sobrecoxa de frango')

  const results = []
  const push = (items) => {
    const clean = items.filter(([, q]) => q > 0)
    if (clean.length === 0) return
    const total = clean.reduce((s, [f, q]) => s + f.protein * q, 0)
    const key = clean.map(([f, q]) => `${f.name}:${q}`).join('|')
    if (results.some((r) => r.key === key)) return
    results.push({
      key,
      total: Math.round(total),
      items: clean.map(([f, q]) => ({ name: f.name, qty: q })),
      parts: clean.map(([f, q]) => partLabel(f, q)),
    })
  }

  // 1) Fonte única de carne barata (porções inteiras ou meias de 100 g)
  if (sobrecoxa) push([[sobrecoxa, roundHalf(remaining / sobrecoxa.protein)]])

  // 2) Ovos + leite (clássico barato) — quantidades inteiras
  if (ovo && leite) {
    const nEgg = Math.min(4, Math.max(2, Math.floor((remaining * 0.7) / ovo.protein)))
    const nMilk = Math.max(1, Math.round((remaining - nEgg * ovo.protein) / leite.protein))
    push([[ovo, nEgg], [leite, nMilk]])
  }

  // 3) Sardinha + ovos
  if (sardinha && ovo) {
    const nEgg = Math.max(1, Math.round((remaining - sardinha.protein) / ovo.protein))
    push([[sardinha, 1], [ovo, nEgg]])
  }

  // 4) Preenchimento greedy (garante variedade), porções inteiras
  const sorted = [...barato].sort((a, b) => b.protein - a.protein)
  for (const seed of sorted) {
    if (results.length >= 5) break
    push([[seed, Math.max(1, Math.round(remaining / seed.protein))]])
  }

  // Ordena pelas que chegam mais perto do alvo
  results.sort((a, b) => Math.abs(a.total - remaining) - Math.abs(b.total - remaining))
  return results.slice(0, 4)
}
