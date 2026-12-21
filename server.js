require('dotenv').config();
const express = require('express');
const { google } = require('googleapis');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Static files (जैसे CSS/JS) और रूट पर index.html सर्व करें
app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

// 1. Google लॉगिन URL बनाएँ
app.get('/auth/google', (req, res) => {
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/youtube.upload']
  });
  res.redirect(url);
});

// 2. Callback रूट (कोड एक्सचेंज)
app.get('/auth/google/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) {
    return res.status(400).send('Authorization code missing.');
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    console.log('Tokens:', tokens);
    res.send('लॉग इन सफल रहा! अब आप इस टैब को बंद कर सकते हैं.');
  } catch (error) {
    res.status(500).send('ऑथेंटिकेशन में समस्या आई: ' + error.message);
  }
});

// 3. SPA या फ्रंटएंड से कोड एक्सचेंज
app.post('/auth/exchange', async (req, res) => {
  const { code } = req.body;
  try {
    const { tokens } = await oauth2Client.getToken(code);
    res.json(tokens);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// 4. रिफ्रेश टोकन का उपयोग करके नया Access Token पाएँ
app.post('/auth/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  try {
    const { credentials } = await oauth2Client.refreshAccessToken();
    res.json(credentials);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
