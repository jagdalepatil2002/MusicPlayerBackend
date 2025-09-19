// Backend server for Vibe Player
// Install dependencies: npm install express pg dotenv ws cors

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const WebSocket = require('ws');

const app = express();
app.use(express.json());
app.use(cors());

const pool = new Pool({
  connectionString: process.env.DATABASE_PUBLIC_URL,
});

// --- User Signup/Login ---
app.post('/api/signup', async (req, res) => {
  const { username, email, password } = req.body;
  const hash = password; // For prototype, store plain (use bcrypt in prod)
  try {
    await pool.query('INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3)', [username, email, hash]);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: 'Signup failed' });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const result = await pool.query('SELECT * FROM users WHERE username=$1 AND password_hash=$2', [username, password]);
  if (result.rows.length) {
    res.json({ success: true, user: result.rows[0] });
  } else {
    res.status(401).json({ error: 'Login failed' });
  }
});

// --- Music Upload (Prototype) ---
app.post('/api/music', async (req, res) => {
  const { title, artist, genre, audio_url, banner_url } = req.body;
  await pool.query('INSERT INTO music (title, artist, genre, audio_url, banner_url) VALUES ($1, $2, $3, $4, $5)', [title, artist, genre, audio_url, banner_url]);
  res.json({ success: true });
});

app.get('/api/music', async (req, res) => {
  const result = await pool.query('SELECT l.title, l.artist, l.genre, l.mood, f.audio_url, f.banner_url FROM music_logic l JOIN music_files f ON l.id = f.music_logic_id');
  res.json(result.rows);
});

// --- Jam Session ---
app.post('/api/jam', async (req, res) => {
  const { creator_id, current_music_id } = req.body;
  const session_link = Math.random().toString(36).substring(2, 10);
  await pool.query('INSERT INTO jam_sessions (creator_id, session_link, current_music_id) VALUES ($1, $2, $3)', [creator_id, session_link, current_music_id]);
  res.json({ session_link });
});

app.post('/api/jam/join', async (req, res) => {
  const { jam_id, user_id } = req.body;
  await pool.query('INSERT INTO jam_participants (jam_id, user_id) VALUES ($1, $2)', [jam_id, user_id]);
  res.json({ success: true });
});

// --- WebSocket for Jam Control ---
const server = app.listen(3000, () => console.log('Server running on port 3000'));
const wss = new WebSocket.Server({ server });
let jamRooms = {};

wss.on('connection', ws => {
  ws.on('message', msg => {
    const data = JSON.parse(msg);
    if (data.type === 'join') {
      ws.jam = data.session_link;
      if (!jamRooms[ws.jam]) jamRooms[ws.jam] = [];
      jamRooms[ws.jam].push(ws);
    }
    if (data.type === 'control' && ws.jam) {
      jamRooms[ws.jam].forEach(client => {
        if (client !== ws) client.send(JSON.stringify(data));
      });
    }
  });
  ws.on('close', () => {
    if (ws.jam && jamRooms[ws.jam]) {
      jamRooms[ws.jam] = jamRooms[ws.jam].filter(client => client !== ws);
    }
  });
});
