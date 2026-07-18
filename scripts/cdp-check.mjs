// Verificação real: abre o app no Edge headless via DevTools Protocol,
// espera montar e lê o DOM + erros de console.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const URL_APP = 'http://localhost:4173/'
const PORT = 9333
const edgeCandidates = [
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const edge = edgeCandidates.find((p) => fs.existsSync(p))
if (!edge) { console.log('no-edge'); process.exit(1) }

const profile = path.join(os.tmpdir(), 'edge_cdp_' + Date.now())
const child = spawn(edge, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${PORT}`,
  URL_APP,
], { stdio: 'ignore' })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function getTarget() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}/json/list`)
      const list = await res.json()
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl)
      if (page) return page.webSocketDebuggerUrl
    } catch {}
    await sleep(300)
  }
  throw new Error('sem alvo devtools')
}

const errors = []
const logs = []

async function main() {
  const wsUrl = await getTarget()
  const ws = new WebSocket(wsUrl)
  let id = 0
  const pending = new Map()
  const send = (method, params = {}) =>
    new Promise((resolve) => { const i = ++id; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })) })

  await new Promise((r) => (ws.onopen = r))
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id) }
    if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails?.exception?.description || JSON.stringify(msg.params.exceptionDetails))
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      logs.push(msg.params.args.map((a) => a.value || a.description).join(' '))
    }
  }
  await send('Runtime.enable')
  await send('Page.enable')

  // Dá tempo do ensureSeed (IndexedDB) + render acontecerem
  await sleep(4000)

  const evalExpr = (expression) => send('Runtime.evaluate', { expression, returnByValue: true })
  const rootText = (await evalExpr("document.getElementById('root')?.innerText || ''")).result?.value || ''
  const navButtons = (await evalExpr("Array.from(document.querySelectorAll('.bottom-nav button')).map(b=>b.textContent).join('|')")).result?.value || ''
  const heroPresent = (await evalExpr("!!document.querySelector('.card')")).result?.value

  console.log('=== ROOT TEXT (primeiros 300) ===')
  console.log(rootText.slice(0, 300).replace(/\n+/g, ' | '))
  console.log('=== NAV ===')
  console.log(navButtons)
  console.log('=== cards presentes:', heroPresent)
  console.log('=== ERROS (' + (errors.length + logs.length) + ') ===')
  ;[...errors, ...logs].forEach((e) => console.log('  ! ' + e))

  const mounted = rootText.length > 20 && navButtons.includes('Hoje')
  console.log('\nRESULT: ' + (mounted && errors.length === 0 ? 'APP MONTOU OK ✓' : 'FALHOU ✗'))
  ws.close()
  child.kill()
  process.exit(mounted && errors.length === 0 ? 0 : 2)
}

main().catch((e) => { console.error('erro:', e.message); child.kill(); process.exit(1) })
