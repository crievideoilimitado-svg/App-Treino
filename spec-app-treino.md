# App de Treino + Proteína — Spec para o Claude Code

> Cole este documento inteiro no Claude Code como primeiro prompt.

---

## 1. Contexto

App pessoal, um único usuário. Não é produto, não tem login, não tem servidor.

**Usuário:** homem, 64 kg, treina musculação 6x por semana, não faz cardio.

**Objetivos:**
1. Aumentar o peitoral (prioridade nº 1)
2. Reduzir gordura abdominal
3. Bater 128 g de proteína por dia gastando pouco

**O app resolve três problemas:** registrar carga e progredir sem calcular na mão, bater a meta de proteína com comida barata, e enxergar a evolução real ao longo dos meses.

---

## 2. Stack e restrições

- **PWA** (React + Vite), instalável na tela inicial do celular
- **IndexedDB** (via Dexie) — 100% local, funciona offline
- **Sem backend, sem conta, sem mensalidade.** Custo de operação zero.
- Exportar/importar backup em JSON (botão nas configurações)
- Mobile-first, uso com **uma mão só**, na academia

---

## 3. Módulo Treino

### 3.1 Divisão fixa

| Dia | Treino | Grupos |
|---|---|---|
| Segunda | A | Perna |
| Terça | B | Costas + Bíceps |
| Quarta | C | Peito + Tríceps |
| Quinta | A | Perna |
| Sexta | B | Costas + Bíceps |
| Sábado | C | Peito + Tríceps |
| Domingo | — | Descanso |

Ao abrir o app, ele já sabe qual treino é hoje. Um toque em "Começar" e a sessão abre com os exercícios e as cargas da última vez.

### 3.2 Treino C — Peito + Tríceps (prioridade do usuário)

Ordem importa: peito superior **primeiro**, com a energia toda.

1. Supino inclinado com halteres — 4x6-10
2. Supino reto (barra ou máquina) — 3x8-12
3. Crucifixo ou voador — 3x10-15
4. **Elevação lateral — 4x12-20**
5. Tríceps corda — 3x10-15
6. Tríceps testa ou francês — 3x8-12

### 3.3 Treino A — Perna

1. Agachamento livre ou hack — 4x6-10
2. Leg press — 3x10-15
3. Cadeira extensora — 3x12-15
4. Mesa flexora ou stiff — 4x8-12
5. Panturrilha em pé — 4x10-15

### 3.4 Treino B — Costas + Bíceps

1. Barra fixa ou puxada alta — 4x6-12
2. Remada curvada ou serrote — 4x8-12
3. Remada baixa — 3x10-15
4. **Elevação lateral — 3x12-20**
5. Rosca direta — 3x8-12
6. Rosca martelo — 3x10-15

> Elevação lateral aparece em B e C de propósito: nessa divisão o deltoide lateral fica sem dia próprio e é o que dá largura ao tronco.

### 3.5 Registro da série

Cada série grava: **carga (kg), reps, RIR** (reps que sobraram no tanque, 0-4).

Interface: campo numérico grande, botões de +/- para ajustar rápido. Nada de digitar com teclado no meio da série.

### 3.6 Motor de progressão (progressão dupla)

Cada exercício tem uma faixa de reps (ex: 8-12).

```
SE todas as séries atingiram o topo da faixa com RIR <= 1:
    → sugerir subir carga na próxima sessão
       +5 kg  (compostos de perna)
       +2,5 kg (compostos de tronco)
       +1 a 2 kg (isolados)
    → e voltar para o fundo da faixa
SENÃO:
    → manter carga, meta = somar 1 rep em alguma série
```

Na tela da sessão, cada exercício mostra a meta do dia:
`Supino inclinado — 22 kg × 8 (bateu 12 na última, subiu a carga)`

### 3.7 Alerta de estagnação

Se um exercício passar **3 sessões sem aumento de carga nem de reps**, marca como estagnado e mostra na revisão semanal.

### 3.8 Gráficos

- Evolução de carga por exercício (linha, no tempo)
- Volume semanal por grupo muscular (barras) — séries × reps × carga
- Recordes pessoais por exercício
- Peso corporal (linha, registro semanal)

---

## 4. Módulo Proteína

### 4.1 Meta

**128 g por dia.** Barra de progresso no topo da tela inicial. Só proteína — sem contar caloria, sem pesar tudo. O objetivo é ser rápido o bastante para o usuário não desistir no terceiro dia.

### 4.2 Banco de alimentos (pré-carregado)

Ordenado por custo-benefício. `barato: true` marca os prioritários.

| Alimento | Porção | Proteína | Barato |
|---|---|---|---|
| Ovo | 1 unidade | 6 g | ✅ |
| Clara de ovo | 1 unidade | 3,6 g | ✅ |
| Sobrecoxa de frango | 100 g | 26 g | ✅ |
| Coxa de frango | 100 g | 25 g | ✅ |
| Peito de frango | 100 g | 31 g | |
| Fígado bovino | 100 g | 26 g | ✅ |
| Carne moída (acém) | 100 g | 26 g | ✅ |
| Patinho moído | 100 g | 27 g | |
| Sardinha em lata | 1 lata drenada | 20 g | ✅ |
| Atum em lata | 1 lata drenada | 26 g | |
| Tilápia | 100 g | 26 g | |
| **PTS (soja texturizada)** | **100 g SECA** | **50 g** | ✅ |
| Feijão cozido | 1 concha | 7 g | ✅ |
| Lentilha cozida | 100 g | 9 g | ✅ |
| Grão de bico cozido | 100 g | 9 g | ✅ |
| Arroz cozido | 100 g | 2,5 g | |
| Leite integral | 1 copo (250 ml) | 8 g | ✅ |
| Leite em pó | 30 g | 8 g | ✅ |
| Iogurte natural | 1 pote (170 g) | 6 g | |
| Queijo minas frescal | 50 g | 8,5 g | |
| Ricota | 100 g | 11 g | ✅ |
| Albumina | 30 g | 24 g | ✅ |
| Amendoim | 30 g | 7,5 g | ✅ |
| Whey concentrado | 1 scoop (30 g) | 24 g | |

### 4.3 Regra especial da PTS

Quando o usuário selecionar PTS, mostrar aviso fixo:

> ⚠️ **Pese SECA.** Ela triplica de peso ao hidratar. 100 g secos = 50 g de proteína; se pesar depois de hidratada, a conta sai 3× errada.

### 4.4 Registro

- Grade de botões grandes com os alimentos mais usados — **um toque adiciona uma porção**
- Toque longo abre o campo para ajustar a quantidade
- Seção "Favoritos" com os 6 mais registrados, sempre no topo
- Histórico do dia embaixo, com opção de desfazer

### 4.5 Fechador de meta

Botão **"Faltam X g — o que como?"**

Calcula o que falta e sugere combinações de alimentos marcados como baratos:

```
Faltam 38 g
→ 3 ovos + 1 copo de leite  (26 g)
→ 150 g de sobrecoxa        (39 g)
→ 1 lata de sardinha + 3 ovos (38 g)
```

Toque na sugestão registra direto.

---

## 5. Progresso corporal

- **Peso corporal:** registro semanal, gráfico de linha com média móvel de 7 dias (o peso oscila; a média é o que importa)
- **Foto de progresso:** 1 por mês, salva local, tela de comparação lado a lado (primeira × atual)
- Lembrete no dia 1 de cada mês

---

## 6. Camada de IA (Claude API)

Chamadas à API da Anthropic, alimentadas com os dados reais do banco local.

### 6.1 Revisão semanal
Toda segunda, envia o resumo da semana (cargas, volume por grupo, exercícios estagnados, média de proteína, peso) e devolve:
- O que progrediu e o que travou
- Um ajuste concreto para a semana seguinte
- Se a proteína ficou abaixo da meta, aponta isso como causa provável de estagnação

### 6.2 Pergunta livre
Campo de chat com o contexto dos últimos 30 dias injetado no prompt. O usuário pergunta sobre **o treino dele**, não sobre treino em geral.

### 6.3 Regra do prompt de sistema
A IA deve ser direta, sem enrolação e sem otimismo forçado. Se o dado mostra estagnação, ela diz que estagnou. Nunca prometer prazo de resultado. Nunca dar conselho médico — em qualquer sinal de dor ou lesão, orientar a procurar um profissional.

---

## 7. Telas

1. **Hoje** — treino do dia + barra de proteína + peso da semana
2. **Sessão** — exercícios, séries, metas de carga, cronômetro de descanso
3. **Comida** — grade de alimentos, meta, fechador de meta
4. **Progresso** — gráficos, recordes, fotos
5. **Revisão** — análise semanal da IA
6. **Ajustes** — editar exercícios da divisão, meta de proteína, backup

---

## 8. Direção visual

Isto é usado em pé, na academia, com a mão suada e o celular na diagonal. O design serve a isso.

- **Fundo escuro** (economiza bateria, não cega em academia de luz baixa)
- **O número é o herói.** A carga aparece em tipo enorme, é a informação que o usuário procura em meio segundo entre uma série e outra. Todo o resto fica quieto em cinza.
- Alvos de toque com no mínimo 56 px de altura
- Uma cor de destaque só, usada exclusivamente para "progrediu" — quando a carga sobe, o número acende. É a recompensa visual do app.
- Sem carrossel, sem modal, sem animação decorativa. Cronômetro de descanso e feedback de toque são as únicas animações.

---

## 9. Ordem de construção

**Não construa tudo de uma vez.** Entregue funcionando, em fases:

1. **Fase 1** — Divisão ABC + registro de série + progressão dupla + gráfico de carga
2. **Fase 2** — Módulo proteína com banco de alimentos e fechador de meta
3. **Fase 3** — Peso corporal + fotos de progresso
4. **Fase 4** — Camada de IA (revisão semanal + chat)
5. **Fase 5** — Módulo corrida (distância, tempo, pace) — para depois

Comece pela Fase 1 e só avance quando ela estiver rodando no celular.

---

## 10. Limites (deixar explícito dentro do app)

Uma linha na tela de Ajustes:

> Este app organiza dados e sugere progressão de carga. Ele não vê sua execução, não corrige técnica e não substitui um profissional de educação física ou nutrição.
