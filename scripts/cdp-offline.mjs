// Verifica de verdade que o PWA funciona offline e que o IndexedDB persiste.
// Roteiro: sobe o preview do build -> abre no Edge headless -> espera o service
// worker ativar -> grava um registro no IndexedDB -> DERRUBA O SERVIDOR e força
// modo offline -> recarrega -> confere que o app ainda monta e que o dado voltou.
// Derrubar o servidor é o ponto central: se a página ainda renderiza, veio do
// cache do service worker, não da rede.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const PORT_APP = 4173
const PORT_CDP = 9334
const URL_APP = `http://localhost:${PORT_APP}/`
const MARKER = 'offline-test-' + Date.now()

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const edge = [
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((p) => fs.existsSync(p))
if (!edge) { console.log('no-edge'); process.exit(1) }

// Vite direto (sem npm) para que child.kill() derrube mesmo o processo.
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT_APP)], {
  stdio: 'ignore',
})

const profile = path.join(os.tmpdir(), 'edge_off_' + Date.now())
let browser

async function waitServer() {
  for (let i = 0; i < 40; i++) {
    try { await fetch(URL_APP); return true } catch {}
    await sleep(300)
  }
  throw new Error('preview não subiu')
}

// Precisa ser a aba do app: em about:blank o IndexedDB e o serviceWorker
// nem existem (contexto opaco), e o teste falha por motivo errado.
async function getTarget() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://localhost:${PORT_CDP}/json/list`)).json()
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl && t.url.includes(`localhost:${PORT_APP}`))
      if (page) return page.webSocketDebuggerUrl
    } catch {}
    await sleep(300)
  }
  throw new Error('sem alvo devtools na URL do app')
}

function cleanup(code) {
  try { browser?.kill() } catch {}
  try { server.kill() } catch {}
  process.exit(code)
}

async function main() {
  await waitServer()
  browser = spawn(edge, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    `--user-data-dir=${profile}`, `--remote-debugging-port=${PORT_CDP}`, URL_APP,
  ], { stdio: 'ignore' })

  const ws = new WebSocket(await getTarget())
  let id = 0
  const pending = new Map()
  const send = (method, params = {}) =>
    new Promise((resolve) => { const i = ++id; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })) })
  await new Promise((r) => (ws.onopen = r))
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data)
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id) }
  }
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Network.enable')

  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (r?.exceptionDetails) return { error: String(r.exceptionDetails.exception?.description || 'erro').split('\n')[0] }
    return { value: r?.result?.value }
  }

  // O alvo do CDP já existe antes do documento real ser criado. Avaliar nesse
  // instante roda no documento vazio inicial (origem opaca), onde IndexedDB e
  // serviceWorker nem existem. Espera o app montar de verdade antes de testar.
  async function waitForApp(label) {
    for (let i = 0; i < 60; i++) {
      const r = await ev("!!document.querySelector('.bottom-nav button')")
      if (r.value === true) return true
      await sleep(500)
    }
    console.log(`   (aviso: app não montou em ${label})`)
    return false
  }
  await waitForApp('carga inicial')

  // 1) Service worker ativo
  const swReady = await ev(`
    navigator.serviceWorker.ready.then(r => 'ativo:' + (r.active ? r.active.state : 'nenhum'))
  `)
  console.log('1. Service worker ->', swReady.value || swReady.error)

  // 2) Grava marcador no IndexedDB (mesmo banco que o Dexie do app usa)
  const wrote = await ev(`
    new Promise((res, rej) => {
      const req = indexedDB.open('treino_proteina')
      req.onerror = () => rej(req.error)
      req.onsuccess = () => {
        const d = req.result
        const tx = d.transaction('weights', 'readwrite')
        tx.objectStore('weights').add({ date: '2099-01-01', kg: 63.5, nota: '${MARKER}' })
        tx.oncomplete = () => res('gravado')
        tx.onerror = () => rej(tx.error)
      }
    })
  `)
  console.log('2. Escrita no IndexedDB ->', wrote.value || wrote.error)

  const seeded = await ev(`
    new Promise((res) => {
      const req = indexedDB.open('treino_proteina')
      req.onsuccess = () => {
        const tx = req.result.transaction('exercises', 'readonly')
        tx.objectStore('exercises').count().onsuccess = (e) => res(e.target.result)
      }
    })
  `)
  console.log('   exercícios semeados ->', seeded.value)

  // Garante que o SW já controla a página antes de cortar a rede
  await sleep(1500)

  // 3) DERRUBA O SERVIDOR + modo offline
  server.kill()
  await sleep(800)
  let serverDown = false
  try { await fetch(URL_APP) } catch { serverDown = true }
  console.log('3. Servidor derrubado ->', serverDown ? 'sim, porta morta' : 'AINDA RESPONDE (teste inválido)')
  await send('Network.emulateNetworkConditions', {
    offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0,
  })

  // 4) Recarrega offline
  await send('Page.reload', { ignoreCache: false })
  await sleep(1000)
  await waitForApp('reload offline')

  const online = await ev('navigator.onLine')
  const rootText = await ev("document.getElementById('root')?.innerText || ''")
  const nav = await ev("Array.from(document.querySelectorAll('.bottom-nav button')).map(b=>b.textContent).join('|')")
  console.log('4. navigator.onLine ->', online.value)
  console.log('   nav renderizada ->', nav.value || '(vazio)')
  console.log('   texto da tela ->', String(rootText.value || '').slice(0, 120).replace(/\n+/g, ' | '))

  // 5) Dado ainda lá?
  const readBack = await ev(`
    new Promise((res) => {
      const req = indexedDB.open('treino_proteina')
      req.onsuccess = () => {
        const tx = req.result.transaction('weights', 'readonly')
        tx.objectStore('weights').getAll().onsuccess = (e) =>
          res(e.target.result.filter(r => r.nota === '${MARKER}').length)
      }
    })
  `)
  console.log('5. Marcador lido de volta offline ->', readBack.value, 'registro(s)')

  const ok =
    String(swReady.value || '').startsWith('ativo:activated') &&
    serverDown &&
    online.value === false &&
    String(nav.value || '').includes('Hoje') &&
    readBack.value === 1

  console.log('\nRESULTADO: ' + (ok ? 'OFFLINE + INDEXEDDB OK ✓' : 'FALHOU ✗'))
  ws.close()
  cleanup(ok ? 0 : 2)
}

main().catch((e) => { console.error('erro:', e.message); cleanup(1) })
