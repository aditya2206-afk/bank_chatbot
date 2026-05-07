require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();

// CORS — restrict to frontend origin
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://localhost:4173'
];
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  }
}));
app.use(express.json({ limit: '1mb' }));

// Simple in-memory rate limiter
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX = 30; // 30 requests per minute per IP

function rateLimit(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now - record.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitMap.set(ip, { windowStart: now, count: 1 });
    return next();
  }

  record.count++;
  if (record.count > RATE_LIMIT_MAX) {
    return res.status(429).json({
      error: 'Too many requests. Please wait a moment before trying again.'
    });
  }
  return next();
}

// Clean up stale rate limit entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of rateLimitMap.entries()) {
    if (now - record.windowStart > RATE_LIMIT_WINDOW_MS * 2) {
      rateLimitMap.delete(ip);
    }
  }
}, 5 * 60 * 1000);

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'MISSING_API_KEY');

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    hasApiKey: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_API_KEY_HERE'
  });
});

// Chat endpoint
app.post('/api/chat', rateLimit, async (req, res) => {
  const { message, history } = req.body;

  // Input validation
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  if (message.length > 10000) {
    return res.status(400).json({ error: 'Message is too long. Please keep it under 10,000 characters.' });
  }

  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'YOUR_API_KEY_HERE') {
    return res.status(503).json({
      error: 'API key not configured. Please add your GEMINI_API_KEY to the backend/.env file.'
    });
  }

  const modelsToTry = [
    "gemini-2.0-flash",
    "gemini-1.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
  ];

  const systemInstruction = `You are a professional banking assistant for Banda Bank. Your sole purpose is to help users with banking, finance, loans, accounts, credit cards, and related services.
If the user asks a question that is completely unrelated to banking or finance (for example: planning trips, cooking, general coding, sports, movies, etc.), you MUST refuse to answer and reply with EXACTLY this message: "I am sorry, but I can only assist you with banking-related queries."
Do not attempt to answer non-banking questions. Maintain a helpful, professional tone.

Guidelines:
- Be concise but thorough. Provide clear, well-structured answers.
- Use markdown formatting when helpful: bold, lists, tables, headings.
- If you're not sure about something, say so honestly.
- When providing step-by-step instructions, use numbered lists.`;

  // Build conversation history for context
  const contents = [];

  if (Array.isArray(history) && history.length > 0) {
    // Only keep the last 20 messages for context window management
    const recentHistory = history.slice(-20);
    for (const msg of recentHistory) {
      contents.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      });
    }
  }

  // Add the current message
  contents.push({
    role: 'user',
    parts: [{ text: message }]
  });

  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: systemInstruction,
      });

      const result = await model.generateContent({ contents });
      const response = await result.response;
      const text = response.text();

      return res.json({ reply: text, model: modelName });
    } catch (error) {
      console.error(`[${modelName}] Error:`, error.message);

      // If it's the last model in the fallback chain, return error
      if (modelName === modelsToTry[modelsToTry.length - 1]) {
        return res.status(502).json({
          error: `All AI models are currently unavailable. Please try again in a few minutes. (${error.message})`
        });
      }
      // Otherwise, try the next model
    }
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 Nova AI Backend running on http://localhost:${PORT}`);
  console.log(`📡 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔑 API Key: ${process.env.GEMINI_API_KEY ? 'Configured' : 'MISSING!'}\n`);
});
