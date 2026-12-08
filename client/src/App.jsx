import { useEffect, useState } from 'react';

export default function App() {
  const [health, setHealth] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  async function loadHealth() {
    try {
      const res = await fetch('/api/health');
      setHealth(await res.json());
    } catch {
      setHealth({ status: 'down', db: { connected: false, error: 'API niet bereikbaar' } });
    }
  }

  async function loadMessages() {
    const res = await fetch('/api/messages');
    if (res.ok) setMessages(await res.json());
  }

  useEffect(() => {
    loadHealth();
    loadMessages();
  }, []);

  async function addMessage(e) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) {
      setError((await res.json()).error || 'De lama weigert (opslaan mislukt)');
      return;
    }
    const msg = await res.json();
    setMessages((m) => [msg, ...m]);
    setText('');
  }

  async function removeMessage(id) {
    const res = await fetch(`/api/messages/${id}`, { method: 'DELETE' });
    if (res.ok) setMessages((m) => m.filter((x) => x.id !== id));
  }

  const dbOk = health?.db?.connected;

  return (
    <main>
      <header>
        <Llama />
        <div>
          <h1>Lama Lounge</h1>
          <p className="sub">Een Coolify-testkudde · React + Node.js + PostgreSQL</p>
        </div>
      </header>

      <section className="card">
        <div className="card-head">
          <h2>Gezondheid van de kudde</h2>
          <button className="ghost" onClick={loadHealth}>Vernieuwen</button>
        </div>
        {!health ? (
          <p>Laden…</p>
        ) : (
          <dl className="status">
            <dt>Lama-API</dt>
            <dd><Badge ok={health.status === 'ok'} /></dd>
            <dt>Hooiberg (DB)</dt>
            <dd><Badge ok={dbOk} /> {!dbOk && <span className="err">{health.db?.error}</span>}</dd>
            {dbOk && (<><dt>Postgres</dt><dd>{health.db.version}</dd></>)}
            {dbOk && (<><dt>Tijd in de wei</dt><dd>{new Date(health.db.time).toLocaleString('nl-BE')}</dd></>)}
            <dt>Stal</dt>
            <dd><code>{health.hostname}</code></dd>
            <dt>Node</dt>
            <dd>{health.node}</dd>
            {health.commit && (<><dt>Commit</dt><dd><code>{health.commit.slice(0, 7)}</code></dd></>)}
          </dl>
        )}
      </section>

      <section className="card">
        <h2>De kudde <span className="count">🦙 {messages.length}</span></h2>
        <p className="hint">Stuur een lama de wei in, redeploy in Coolify, en kijk of de kudde compleet blijft.</p>
        <form onSubmit={addMessage}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Wat heeft je lama te zeggen?"
            maxLength={500}
            disabled={!dbOk}
          />
          <button disabled={!dbOk || !text.trim()}>Wei in 🦙</button>
        </form>
        {error && <p className="err">{error}</p>}
        <ul>
          {messages.map((m) => (
            <li key={m.id}>
              <span className="avatar" aria-hidden>{LLAMA_FACES[m.id % LLAMA_FACES.length]}</span>
              <div className="msg">
                <span>{m.text}</span>
                <small>{new Date(m.created_at).toLocaleString('nl-BE')}</small>
              </div>
              <button className="ghost" onClick={() => removeMessage(m.id)} aria-label="Lama naar huis sturen" title="Naar huis sturen">✕</button>
            </li>
          ))}
          {dbOk && messages.length === 0 && <li className="empty">Nog geen lama's in de wei. Stuur de eerste erin!</li>}
        </ul>
      </section>
    </main>
  );
}

function Badge({ ok }) {
  return <span className={`badge ${ok ? 'ok' : 'bad'}`}>{ok ? 'Blije lama' : 'Lama spuugt'}</span>;
}

const LLAMA_FACES = ['🦙', '🌾', '🧶', '🏔️', '🌵'];

// Eigen getekende lama (SVG)
function Llama() {
  return (
    <svg className="llama" viewBox="0 0 120 130" role="img" aria-label="Lama">
      {/* oren */}
      <path d="M70 14 q-3 -12 4 -12 q4 4 1 16z" fill="#f4e6cf" stroke="#5a3e2b" strokeWidth="2.5" />
      <path d="M84 14 q2 -12 8 -10 q2 6 -4 16z" fill="#f4e6cf" stroke="#5a3e2b" strokeWidth="2.5" />
      {/* nek + hoofd */}
      <path d="M66 22 q14 -10 28 0 q6 8 2 16 l-8 4 l0 44 l-24 0 l0 -44 q-6 -10 2 -20z" fill="#fbf3e4" stroke="#5a3e2b" strokeWidth="2.5" />
      {/* snuit */}
      <ellipse cx="94" cy="34" rx="10" ry="8" fill="#f4e6cf" stroke="#5a3e2b" strokeWidth="2.5" />
      <circle cx="98" cy="32" r="1.6" fill="#5a3e2b" />
      <path d="M92 39 q3 2 6 0" fill="none" stroke="#5a3e2b" strokeWidth="2" strokeLinecap="round" />
      {/* oog + wang */}
      <circle cx="80" cy="26" r="2.8" fill="#3b2a1f" />
      <circle cx="81" cy="25" r="0.9" fill="#fff" />
      <circle cx="84" cy="33" r="3" fill="#f2a48c" opacity=".7" />
      {/* kuif */}
      <path d="M70 16 q4 -6 8 -1 q3 -6 8 0" fill="#fbf3e4" stroke="#5a3e2b" strokeWidth="2.5" strokeLinecap="round" />
      {/* lijf */}
      <path d="M22 70 q-4 -20 20 -20 l44 0 q12 0 12 18 q0 22 -20 22 l-40 0 q-16 0 -16 -20z" fill="#fbf3e4" stroke="#5a3e2b" strokeWidth="2.5" />
      {/* staart */}
      <path d="M22 64 q-10 -2 -8 8 q4 2 8 -2" fill="#fbf3e4" stroke="#5a3e2b" strokeWidth="2.5" />
      {/* dekentje */}
      <path d="M44 51 l34 0 l0 24 l-34 0z" fill="#c8553d" stroke="#5a3e2b" strokeWidth="2.5" />
      <path d="M44 59 l34 0 M44 67 l34 0" stroke="#f2c14e" strokeWidth="3" />
      <path d="M48 75 l0 5 M54 75 l0 5 M60 75 l0 5 M66 75 l0 5 M72 75 l0 5" stroke="#c8553d" strokeWidth="2" strokeLinecap="round" />
      {/* poten */}
      <g stroke="#5a3e2b" strokeWidth="2.5" fill="#fbf3e4">
        <rect x="28" y="86" width="9" height="34" rx="4" />
        <rect x="42" y="88" width="9" height="32" rx="4" />
        <rect x="68" y="88" width="9" height="32" rx="4" />
        <rect x="82" y="86" width="9" height="34" rx="4" />
      </g>
      <g fill="#5a3e2b">
        <rect x="28" y="116" width="9" height="5" rx="2" />
        <rect x="42" y="116" width="9" height="5" rx="2" />
        <rect x="68" y="116" width="9" height="5" rx="2" />
        <rect x="82" y="116" width="9" height="5" rx="2" />
      </g>
    </svg>
  );
}
