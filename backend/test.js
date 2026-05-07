require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');

async function test() {
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.0-pro" });
    const result = await model.generateContent("Hello!");
    fs.writeFileSync('out.txt', await result.response.text());
  } catch (e) {
    fs.writeFileSync('out.txt', JSON.stringify({ name: e.name, message: e.message, status: e.status }));
  }
}
test();
