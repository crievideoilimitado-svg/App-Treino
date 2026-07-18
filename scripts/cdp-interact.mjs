// Testa fluxos com escrita: iniciar sessão + registrar série, e registrar comida.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const URL_APP = 'http://localhost:4173/'
const PORT = 9334
const edge = ['C:/Program Files/Microsoft/Edge/Application/msedge.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p))
const profile = path.join(os.tmpdir(), 'edge_cdp_i_' + Date.now())
const child = spawn(edge, ['--headless=new','--disable-gpu','--no-sandbox',`--user-data-dir=${profile}`,`--remote-debugging-port=${PORT}`, URL_APP], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function getTarget() {
  for (let i = 0; i < 30; i++) {
    try { const l = await (await fetch(`http://localhost:${PORT}/json/list`)).json(); const p = l.find((t) => t.type === 'page' && t.webSocketDebuggerUrl); if (p) return p.webSocketDebuggerUrl } catch {}
    await sleep(300)
  }
  throw new Error('sem alvo')
}

const errors = []
async function main() {
  const ws = new WebSocket(await getTarget())
  let id = 0; const pending = new Map()
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
  await new Promise((r) => (ws.onopen = r))
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id) } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || 'exc') }
  await send('Runtime.enable')
  const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.value
  // helper de clique por texto
  const clickText = async (sel, text) => ev(`(()=>{const el=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.textContent.includes(${JSON.stringify(text)}));if(el){el.click();return true}return false})()`)

  await sleep(3500)
  const results = []

  // 1) Iniciar sessão
  const clicked1 = await clickText('button', 'Começar')
  await sleep(2000)
  const inSession = await ev("document.body.innerText.includes('Encerrar treino')")
  const hasEx = await ev("document.body.innerText.includes('Supino inclinado')")
  if (!inSession) console.log('DEBUG click Começar=', clicked1, ' body=', (await ev('document.body.innerText')).slice(0, 200).replace(/\n/g, ' | '))
  results.push(['abre sessão do Treino C', inSession && hasEx])

  // 2) Registrar uma série (primeiro exercício)
  const beforePills = await ev("document.querySelectorAll('.pill').length")
  await clickText('button', 'Registrar série')
  await sleep(1200)
  const afterPills = await ev("document.querySelectorAll('.pill').length")
  const restTimer = await ev("!!document.querySelector('.rest-timer')")
  results.push(['registra série (pill nova)', afterPills > beforePills])
  results.push(['cronômetro de descanso aparece', restTimer])

  // 3) Encerra treino -> volta pra Hoje
  await clickText('button', 'Encerrar treino')
  await sleep(800)
  const backHome = await ev("document.body.innerText.includes('Retomar') || document.body.innerText.includes('Começar')")
  results.push(['encerra e volta pra Hoje', backHome])

  // 4) Comida: registra um alimento
  await clickText('.bottom-nav button', 'Comida')
  await sleep(900)
  // food-btn responde a pointerdown/up (tap curto), não a click
  await ev(`(()=>{const el=[...document.querySelectorAll('.food-btn')].find(e=>e.textContent.includes('Ovo'));if(!el)return false;el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));return true})()`)
  await sleep(800)
  const proteinLogged = await ev("(()=>{const m=document.body.innerText.match(/(\\d+)\\s*\\/\\s*128/);return m?Number(m[1]):0})()")
  results.push(['registra Ovo (proteína > 0)', proteinLogged > 0])

  console.log('=== FLUXOS ===')
  let allOk = true
  for (const [name, ok] of results) { console.log((ok ? 'ok  ' : 'FALHA ') + name); if (!ok) allOk = false }
  console.log('erros console:', errors.length)
  errors.forEach((e) => console.log('  ! ' + e))
  console.log('\nRESULT: ' + (allOk && errors.length === 0 ? 'FLUXOS OK ✓' : 'FALHOU ✗'))
  ws.close(); child.kill(); process.exit(allOk && errors.length === 0 ? 0 : 2)
}
main().catch((e) => { console.error(e.message); child.kill(); process.exit(1) })
