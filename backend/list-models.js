const https = require('https');
require('dotenv').config();

const key = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;

https.get(url, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const fs = require('fs');
    try {
      const parsed = JSON.parse(data);
      const names = parsed.models ? parsed.models.map(m => m.name) : parsed;
      fs.writeFileSync('models.json', JSON.stringify(names, null, 2));
    } catch(e) {
      fs.writeFileSync('models.json', data);
    }
  });
}).on('error', err => {
  console.log(err.message);
});
