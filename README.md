# Treino + Proteína

App pessoal (single-user, 100% local, offline) para registrar treino com progressão
de carga automática e bater a meta de proteína gastando pouco. PWA instalável no celular.

- **Stack:** React + Vite, IndexedDB via Dexie, PWA (service worker + manifest).
- **Sem backend, sem conta, sem mensalidade.** Todos os dados ficam no aparelho.

## Rodar em desenvolvimento

O Node.js foi instalado em modo portátil pelo winget. Se `node` não estiver no PATH,
adicione a pasta abaixo ou reinicie o terminal:

```
C:\Users\ygorc\AppData\Local\Microsoft\WinGet\Packages\OpenJS.NodeJS.LTS_Microsoft.Winget.Source_8wekyb3d8bbwe\node-v24.18.0-win-x64
```

```bash
npm install        # já feito
npm run dev        # servidor de desenvolvimento
npm run build      # gera a pasta dist/ (estática)
npm run preview    # serve o build para testar
```

## Instalar no celular

O PWA precisa ser servido por HTTP(S). Opções de custo zero:

1. **Rede local:** rode `npm run preview -- --host` no PC e abra o IP mostrado
   (ex: `http://192.168.0.x:4173`) no navegador do celular → menu → *Instalar app*.
2. **Hospedagem estática grátis:** rode `npm run build` e suba a pasta `dist/`
   no Netlify (arrastar e soltar), Vercel ou GitHub Pages. Abra a URL no celular
   e instale na tela inicial.

Depois de instalado, funciona **offline**.

## Camada de IA (opcional)

Em **Ajustes → Inteligência**, cole sua chave da API da Anthropic. Ela é guardada
só neste aparelho e habilita a **Revisão semanal** e o **chat** (tela Revisão).
A chave nunca sai do dispositivo a não ser nas chamadas diretas à API da Anthropic.

## Backup

**Ajustes → Backup** exporta/importa todos os dados em um arquivo JSON.

## Estrutura

```
src/
  data/        divisão ABC e banco de alimentos (dados semente)
  db/          schema Dexie + seeding
  lib/         progressão dupla, estatísticas, fechador de meta, IA, backup, datas
  components/  gráficos SVG, stepper +/-, cronômetro de descanso
  screens/     Hoje, Sessão, Comida, Progresso, Revisão, Ajustes
scripts/       geração de ícones e testes (lógica + navegador headless)
```

## Testes

```bash
node scripts/test-logic.mjs      # lógica pura (progressão, fechador, stats)
node scripts/cdp-check.mjs       # app monta no navegador (precisa do preview rodando)
node scripts/cdp-interact.mjs    # fluxos de escrita (sessão, série, comida)
```

## Fases

Fases 1 a 4 do spec estão implementadas (treino, proteína, corpo/fotos, IA).
A **Fase 5 (módulo corrida)** ficou de fora de propósito — o spec a marca como "para depois".
