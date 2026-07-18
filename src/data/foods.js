// Banco de alimentos pré-carregado (spec §4.2), ordenado por custo-benefício.
// protein = gramas de proteína por porção. barato = prioritário.
export const DEFAULT_FOODS = [
  { name: 'Ovo',                   portion: '1 unidade',        protein: 6,    barato: true },
  { name: 'Clara de ovo',          portion: '1 unidade',        protein: 3.6,  barato: true },
  { name: 'Sobrecoxa de frango',   portion: '100 g',            protein: 26,   barato: true },
  { name: 'Coxa de frango',        portion: '100 g',            protein: 25,   barato: true },
  { name: 'Peito de frango',       portion: '100 g',            protein: 31,   barato: false },
  { name: 'Fígado bovino',         portion: '100 g',            protein: 26,   barato: true },
  { name: 'Carne moída (acém)',    portion: '100 g',            protein: 26,   barato: true },
  { name: 'Patinho moído',         portion: '100 g',            protein: 27,   barato: false },
  { name: 'Sardinha em lata',      portion: '1 lata drenada',   protein: 20,   barato: true },
  { name: 'Atum em lata',          portion: '1 lata drenada',   protein: 26,   barato: false },
  { name: 'Tilápia',               portion: '100 g',            protein: 26,   barato: false },
  { name: 'PTS (soja texturizada)',portion: '100 g SECA',       protein: 50,   barato: true, pts: true },
  { name: 'Feijão cozido',         portion: '1 concha',         protein: 7,    barato: true },
  { name: 'Lentilha cozida',       portion: '100 g',            protein: 9,    barato: true },
  { name: 'Grão de bico cozido',   portion: '100 g',            protein: 9,    barato: true },
  { name: 'Arroz cozido',          portion: '100 g',            protein: 2.5,  barato: false },
  { name: 'Leite integral',        portion: '1 copo (250 ml)',  protein: 8,    barato: true },
  { name: 'Leite em pó',           portion: '30 g',             protein: 8,    barato: true },
  { name: 'Iogurte natural',       portion: '1 pote (170 g)',   protein: 6,    barato: false },
  { name: 'Queijo minas frescal',  portion: '50 g',             protein: 8.5,  barato: false },
  { name: 'Ricota',                portion: '100 g',            protein: 11,   barato: true },
  { name: 'Albumina',              portion: '30 g',             protein: 24,   barato: true },
  { name: 'Amendoim',              portion: '30 g',             protein: 7.5,  barato: true },
  { name: 'Whey concentrado',      portion: '1 scoop (30 g)',   protein: 24,   barato: false },
]

export const PTS_WARNING =
  'Pese SECA. Ela triplica de peso ao hidratar. 100 g secos = 50 g de proteína; ' +
  'se pesar depois de hidratada, a conta sai 3× errada.'
