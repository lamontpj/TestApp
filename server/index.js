import express from 'express';
import pg from 'pg';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.warn('[db] DATABASE_URL is niet gezet – de app start, maar de database-functies werken niet.');
}

const pool = DATABASE_URL
  ? new pg.Pool({
      connectionString: DATABASE_URL,
      ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    })
  : null;

let dbReady = false;

// Wacht tot de database bereikbaar is (in Coolify kan Postgres trager opstarten dan de app)
async function initDb(retries = 30) {
  if (!pool) return;
  for (let i = 1; i <= retries; i++) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS messages (
          id         SERIAL PRIMARY KEY,
          text       TEXT NOT NULL CHECK (char_length(text) BETWEEN 1 AND 500),
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);
      dbReady = true;
      console.log('[db] verbonden en tabel "messages" klaar');
      return;
    } catch (err) {
      console.warn(`[db] poging ${i}/${retries} mislukt: ${err.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  console.error('[db] kon geen verbinding maken met de database');
}

const app = express();
app.use(express.json());

const requireDb = (req, res, next) =>
  pool && dbReady ? next() : res.status(503).json({ error: 'Database niet beschikbaar' });

app.get('/api/health', async (req, res) => {
  const info = {
    status: 'ok',
    hostname: os.hostname(),
    node: process.version,
    uptimeSeconds: Math.round(process.uptime()),
    commit: process.env.SOURCE_COMMIT || null,
    db: { connected: false },
  };
  if (pool) {
    try {
      const { rows } = await pool.query('SELECT now() AS time, version() AS version');
      info.db = { connected: true, time: rows[0].time, version: rows[0].version.split(' on ')[0] };
    } catch (err) {
      info.db = { connected: false, error: err.message };
    }
  } else {
    info.db.error = 'DATABASE_URL niet ingesteld';
  }
  res.status(info.db.connected ? 200 : 503).json(info);
});

app.get('/api/messages', requireDb, async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM messages ORDER BY created_at DESC LIMIT 100');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

app.post('/api/messages', requireDb, async (req, res, next) => {
  const text = String(req.body?.text ?? '').trim();
  if (!text || text.length > 500) return res.status(400).json({ error: 'Tekst moet 1–500 tekens zijn' });
  try {
    const { rows } = await pool.query('INSERT INTO messages (text) VALUES ($1) RETURNING *', [text]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/messages/:id', requireDb, async (req, res, next) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM messages WHERE id = $1', [Number(req.params.id)]);
    res.status(rowCount ? 204 : 404).end();
  } catch (err) {
    next(err);
  }
});

// Gebouwde React-app serveren (na `npm run build`)
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Interne serverfout' });
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[app] luistert op http://0.0.0.0:${PORT}`);
  initDb();
});

// Netjes afsluiten bij redeploy door Coolify
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    console.log(`[app] ${sig} ontvangen, afsluiten...`);
    server.close(() => (pool ? pool.end() : Promise.resolve()).then(() => process.exit(0)));
  });
}
