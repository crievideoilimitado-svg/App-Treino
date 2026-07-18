// Divisão fixa ABC (spec §3.1). type define o incremento de progressão (§3.6).
//   leg      -> compostos de perna     (+5 kg)
//   torso    -> compostos de tronco    (+2,5 kg)
//   isolation-> isolados               (+1 a 2 kg)  usamos 2

// Mapa dia-da-semana -> treino. 0 = domingo (descanso).
export const WEEKDAY_MAP = {
  0: null, // Domingo — descanso
  1: 'A',  // Segunda — Perna
  2: 'B',  // Terça — Costas + Bíceps
  3: 'C',  // Quarta — Peito + Tríceps
  4: 'A',  // Quinta — Perna
  5: 'B',  // Sexta — Costas + Bíceps
  6: 'C',  // Sábado — Peito + Tríceps
}

export const WORKOUT_NAMES = {
  A: 'Perna',
  B: 'Costas + Bíceps',
  C: 'Peito + Tríceps',
}

// order = ordem na sessão. increment = passo de carga sugerido (kg).
export const DEFAULT_EXERCISES = [
  // Treino C — Peito + Tríceps (prioridade). Peito superior primeiro.
  { workout: 'C', order: 1, name: 'Supino inclinado com halteres', muscle: 'Peito', sets: 4, repMin: 6,  repMax: 10, type: 'torso',     increment: 2.5 },
  { workout: 'C', order: 2, name: 'Supino reto (barra ou máquina)', muscle: 'Peito', sets: 3, repMin: 8,  repMax: 12, type: 'torso',     increment: 2.5 },
  { workout: 'C', order: 3, name: 'Crucifixo ou voador',           muscle: 'Peito', sets: 3, repMin: 10, repMax: 15, type: 'isolation', increment: 2 },
  { workout: 'C', order: 4, name: 'Elevação lateral',              muscle: 'Ombro', sets: 4, repMin: 12, repMax: 20, type: 'isolation', increment: 2 },
  { workout: 'C', order: 5, name: 'Tríceps corda',                 muscle: 'Tríceps', sets: 3, repMin: 10, repMax: 15, type: 'isolation', increment: 2 },
  { workout: 'C', order: 6, name: 'Tríceps testa ou francês',      muscle: 'Tríceps', sets: 3, repMin: 8,  repMax: 12, type: 'isolation', increment: 2 },

  // Treino A — Perna
  { workout: 'A', order: 1, name: 'Agachamento livre ou hack', muscle: 'Perna', sets: 4, repMin: 6,  repMax: 10, type: 'leg',       increment: 5 },
  { workout: 'A', order: 2, name: 'Leg press',                 muscle: 'Perna', sets: 3, repMin: 10, repMax: 15, type: 'leg',       increment: 5 },
  { workout: 'A', order: 3, name: 'Cadeira extensora',         muscle: 'Perna', sets: 3, repMin: 12, repMax: 15, type: 'isolation', increment: 2 },
  { workout: 'A', order: 4, name: 'Mesa flexora ou stiff',     muscle: 'Perna', sets: 4, repMin: 8,  repMax: 12, type: 'leg',       increment: 5 },
  { workout: 'A', order: 5, name: 'Panturrilha em pé',         muscle: 'Panturrilha', sets: 4, repMin: 10, repMax: 15, type: 'isolation', increment: 2 },

  // Treino B — Costas + Bíceps
  { workout: 'B', order: 1, name: 'Barra fixa ou puxada alta',      muscle: 'Costas', sets: 4, repMin: 6,  repMax: 12, type: 'torso',     increment: 2.5 },
  { workout: 'B', order: 2, name: 'Remada curvada ou serrote',      muscle: 'Costas', sets: 4, repMin: 8,  repMax: 12, type: 'torso',     increment: 2.5 },
  { workout: 'B', order: 3, name: 'Remada baixa',                   muscle: 'Costas', sets: 3, repMin: 10, repMax: 15, type: 'torso',     increment: 2.5 },
  { workout: 'B', order: 4, name: 'Elevação lateral',              muscle: 'Ombro', sets: 3, repMin: 12, repMax: 20, type: 'isolation', increment: 2 },
  { workout: 'B', order: 5, name: 'Rosca direta',                   muscle: 'Bíceps', sets: 3, repMin: 8,  repMax: 12, type: 'isolation', increment: 2 },
  { workout: 'B', order: 6, name: 'Rosca martelo',                  muscle: 'Bíceps', sets: 3, repMin: 10, repMax: 15, type: 'isolation', increment: 2 },
]
