import React, { useState, useEffect, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting } from '../db/db.js'
import { weekStartISO, fmtShort } from '../lib/date.js'
import { weeklyReview, freeQuestion } from '../lib/ai.js'

export default function Review() {
  const [tab, setTab] = useState('review')
  const hasKey = useLiveQuery(async () => !!(await getSetting('aiApiKey')), [])

  return (
    <div className="screen">
      <div className="screen-title">Revisão · IA</div>

      {hasKey === false && (
        <div className="notice">
          Configure sua chave da API da Anthropic em <b>Ajustes</b> para usar a revisão semanal e o chat.
        </div>
      )}

      <div className="chip-row" style={{ marginBottom: 14 }}>
        <button className={`btn sm ${tab === 'review' ? 'primary' : 'ghost'}`} onClick={() => setTab('review')}>Revisão semanal</button>
        <button className={`btn sm ${tab === 'chat' ? 'primary' : 'ghost'}`} onClick={() => setTab('chat')}>Pergunta livre</button>
      </div>

      {tab === 'review' ? <WeeklyReview disabled={!hasKey} /> : <ChatPanel disabled={!hasKey} />}
    </div>
  )
}

function WeeklyReview({ disabled }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const week = weekStartISO()
  const saved = useLiveQuery(() => db.reviews.where('weekStart').equals(week).last(), [week])

  async function run() {
    setLoading(true); setError(null)
    try {
      const { text, summary } = await weeklyReview()
      await db.reviews.add({ weekStart: week, ts: Date.now(), text, summary })
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="card">
        <div className="muted small">Semana de {fmtShort(week)}</div>
        <div className="tiny muted" style={{ marginTop: 4 }}>
          Envia o resumo real da semana (cargas, volume, estagnação, proteína, peso) e devolve o que progrediu, o que travou e um ajuste concreto.
        </div>
        <div style={{ height: 12 }} />
        <button className="btn primary" onClick={run} disabled={disabled || loading}>
          {loading ? <span className="spinner" /> : (saved ? '↻ Gerar de novo' : 'Gerar revisão da semana')}
        </button>
      </div>

      {error && <div className="notice">Erro: {error}</div>}

      {saved && (
        <div className="card fade">
          <div className="tiny muted" style={{ marginBottom: 8 }}>{new Date(saved.ts).toLocaleString('pt-BR')}</div>
          <Markdownish text={saved.text} />
        </div>
      )}
    </div>
  )
}

function ChatPanel({ disabled }) {
  const [history, setHistory] = useState([]) // {role, content}
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const endRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [history, loading])

  async function send() {
    const q = input.trim()
    if (!q) return
    setInput(''); setError(null); setLoading(true)
    const newHistory = [...history, { role: 'user', content: q }]
    setHistory(newHistory)
    try {
      // envia apenas o histórico anterior; a pergunta atual leva o contexto de 30d embutido
      const answer = await freeQuestion(q, history)
      setHistory([...newHistory, { role: 'assistant', content: answer }])
    } catch (e) {
      setError(e.message)
      setHistory(history) // desfaz em caso de erro
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="tiny muted" style={{ marginBottom: 10 }}>
        Pergunte sobre o <b>seu</b> treino — o app injeta seus dados dos últimos 30 dias no contexto.
      </div>

      {history.length === 0 && (
        <div className="chip-row" style={{ marginBottom: 12 }}>
          {['Meu peitoral está progredindo?', 'O que travou essa semana?', 'Estou batendo a proteína?'].map((s) => (
            <button key={s} className="btn sm ghost" onClick={() => setInput(s)}>{s}</button>
          ))}
        </div>
      )}

      {history.map((m, i) => (
        <div key={i} className="card" style={{ background: m.role === 'user' ? 'var(--surface-2)' : 'var(--surface)' }}>
          <div className="tiny muted" style={{ marginBottom: 4 }}>{m.role === 'user' ? 'Você' : 'Treinador'}</div>
          <Markdownish text={m.content} />
        </div>
      ))}
      {loading && <div className="card"><span className="spinner" /></div>}
      {error && <div className="notice">Erro: {error}</div>}
      <div ref={endRef} />

      <div className="row" style={{ gap: 8, marginTop: 8 }}>
        <input className="field grow" value={input} placeholder="Escreva sua pergunta…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()} disabled={disabled} />
        <button className="btn sm primary" onClick={send} disabled={disabled || loading || !input.trim()}>Enviar</button>
      </div>
    </div>
  )
}

// Render mínimo de markdown (negrito, listas, quebras) sem dependência.
function Markdownish({ text }) {
  const lines = text.split('\n')
  return (
    <div className="small" style={{ lineHeight: 1.55 }}>
      {lines.map((ln, i) => {
        const html = ln
          .replace(/&/g, '&amp;').replace(/</g, '&lt;')
          .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
          .replace(/^### (.*)/, '<b>$1</b>')
          .replace(/^## (.*)/, '<b>$1</b>')
        const isBullet = /^\s*[-*]\s+/.test(ln)
        return (
          <div key={i} style={{ paddingLeft: isBullet ? 14 : 0, marginBottom: ln.trim() ? 4 : 8 }}
            dangerouslySetInnerHTML={{ __html: isBullet ? '• ' + html.replace(/^\s*[-*]\s+/, '') : html }} />
        )
      })}
    </div>
  )
}
