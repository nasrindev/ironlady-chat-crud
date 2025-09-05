require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./db');
const fetch = require('node-fetch');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const PORT = process.env.PORT || 4000;

/*
 Simple FAQ knowledge base for Iron Lady's leadership programs.
 Edit this object to add/change Q/A pairs.
*/
const faqKB = [
  { q: "program duration", a: "Most leadership programs run between 8 to 12 weeks depending on the cohort." },
  { q: "mode", a: "Programs are delivered online with live sessions and self-paced materials." },
  { q: "certification", a: "On successful completion, participants receive an Iron Lady Leadership certificate." },
  { q: "mentors", a: "Mentors include experienced corporate leaders and women-in-leadership coaches." },
  { q: "eligibility", a: "Open to mid-level professionals with 2+ years of experience. Some advanced courses require prior leadership experience." },
  { q: "cost", a: "Please check the website or contact admissions for up-to-date pricing." }
];

// Helper: simple matching
function findFAQAnswer(query) {
  const q = query.toLowerCase();
  for (const item of faqKB) {
    if (q.includes(item.q)) return item.a;
  }
  // also check keywords:
  if (q.includes('duration')) return faqKB.find(x => x.q==="program duration").a;
  if (q.includes('mode') || q.includes('online')) return faqKB.find(x => x.q==="mode").a;
  if (q.includes('certification') || q.includes('certificate')) return faqKB.find(x => x.q==="certification").a;
  if (q.includes('mentor') || q.includes('mentors')) return faqKB.find(x => x.q==="mentors").a;
  return null;
}

// Chatbot endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: "No message provided" });

    // 1) try KB
    const kbAnswer = findFAQAnswer(message);
    if (kbAnswer) {
      return res.json({ source: 'kb', answer: kbAnswer });
    }

    // 2) If no KB hit and OPENAI_API_KEY exists, call LLM as fallback
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      const defaultAnswer = "Sorry — I don't know the answer to that right now. Please contact admissions@ironlady.org.";
      return res.json({ source: 'none', answer: defaultAnswer });
    }

    // Call OpenAI Chat Completion
    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    const systemPrompt = `You are an assistant trained to answer FAQs about Iron Lady's leadership programs. Be concise and clarifying. If you don't know, say you don't know and suggest contact email admissions@ironlady.org.`;

    const body = {
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `FAQ question: ${message}` }
      ],
      max_tokens: 300,
      temperature: 0.2
    };

    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!resp.ok) {
      const text = await resp.text();
      console.error('OpenAI error', text);
      return res.json({ source: 'llm', answer: "I couldn't reach the AI service. Please try later." });
    }

    const data = await resp.json();
    const answer = data.choices && data.choices[0].message.content.trim();
    return res.json({ source: 'llm', answer });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});


/* CRUD endpoints for courses */

// Create course
app.post('/api/courses', (req, res) => {
  const { title, description, duration, mode, mentors, certification } = req.body;
  if (!title) return res.status(400).json({ error: 'title required' });
  const sql = `INSERT INTO courses (title, description, duration, mode, mentors, certification)
               VALUES (?, ?, ?, ?, ?, ?)`;
  db.run(sql, [title, description, duration, mode, mentors, certification], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID });
  });
});

// Read all
app.get('/api/courses', (req,res) => {
  db.all(`SELECT * FROM courses ORDER BY created_at DESC`, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Read one
app.get('/api/courses/:id', (req,res) => {
  const id = req.params.id;
  db.get(`SELECT * FROM courses WHERE id=?`, [id], (err,row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'not found' });
    res.json(row);
  });
});

// Update
app.put('/api/courses/:id', (req,res) => {
  const id = req.params.id;
  const { title, description, duration, mode, mentors, certification } = req.body;
  const sql = `UPDATE courses SET title=?, description=?, duration=?, mode=?, mentors=?, certification=? WHERE id=?`;
  db.run(sql, [title, description, duration, mode, mentors, certification, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'not found' });
    res.json({ updated: true });
  });
});

// Delete
app.delete('/api/courses/:id', (req,res) => {
  const id = req.params.id;
  db.run(`DELETE FROM courses WHERE id=?`, [id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'not found' });
    res.json({ deleted: true });
  });
});

app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
