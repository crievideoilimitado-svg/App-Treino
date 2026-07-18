import React, { useState } from 'react'
import Today from './screens/Today.jsx'
import Session from './screens/Session.jsx'
import Food from './screens/Food.jsx'
import Progress from './screens/Progress.jsx'
import Review from './screens/Review.jsx'
import Settings from './screens/Settings.jsx'

const TABS = [
  { id: 'today', label: 'Hoje', ico: '🏋️' },
  { id: 'food', label: 'Comida', ico: '🍳' },
  { id: 'progress', label: 'Progresso', ico: '📈' },
  { id: 'review', label: 'Revisão', ico: '🧠' },
  { id: 'settings', label: 'Ajustes', ico: '⚙️' },
]

export default function App() {
  const [tab, setTab] = useState('today')
  const [sessionId, setSessionId] = useState(null) // sessão de treino em andamento

  if (sessionId) {
    return <Session sessionId={sessionId} onExit={() => setSessionId(null)} />
  }

  return (
    <div className="app">
      <main className="fade" key={tab}>
        {tab === 'today' && <Today onStart={(id) => setSessionId(id)} onGoFood={() => setTab('food')} />}
        {tab === 'food' && <Food />}
        {tab === 'progress' && <Progress />}
        {tab === 'review' && <Review />}
        {tab === 'settings' && <Settings />}
      </main>

      <nav className="bottom-nav">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <span className="ico">{t.ico}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
