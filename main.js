// main.js — FINAL WORKING VERSION (November 2025)
const { app, BrowserWindow, ipcMain } = require('electron');
const WebSocket = require('ws');
const axios = require('axios');
const fs = require('fs');
const player = require('play-sound')();
const path = require('path');
const { exec } = require('child_process');

// DISABLE GPU CRASH (FIXES YOUR ERROR)
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('no-sandbox');

let win, ws;
let isSpeaking = false;
const config = require('./config.json');

// Auto-mute your mic when Denn speaks (download nircmd.exe from https://www.nirsoft.net/utils/nircmd.html)
function muteMyMic() { exec('nircmd.exe mutesysvolume 1'); }
function unmuteMyMic() { exec('nircmd.exe mutesysvolume 0'); }

function createWindow() {
  win = new BrowserWindow({
    width: 500,
    height: 840,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });
  win.loadFile('index.html');
}

app.whenReady().then(createWindow);

// START LISTENING
ipcMain.on('start-listening', async () => {
  try {
    const tokenRes = await axios.post('https://api.assemblyai.com/v2/realtime/token', 
      { expires_in: 3600 },
      { headers: { authorization: config.assemblyai_api_key } }
    );

    ws = new WebSocket(`wss://api.assemblyai.com/v2/realtime/ws?sample_rate=16000&token=${tokenRes.data.token}`);

    ws.on('open', () => win.webContents.send('log', 'Connected to AssemblyAI — Say "Hey Denn"'));

    ws.on('message', async (data) => {
      const msg = JSON.parse(data);
      if (msg.message_type !== 'FinalTranscript' || !msg.text || msg.text.length < 8) return;

      const lowerText = msg.text.toLowerCase();
      const triggers = ['denn', 'den', 'hey denn', 'hey den', 'sales', 'cto', 'technical'];

      if (!triggers.some(t => lowerText.includes(t))) return;

      win.webContents.send('log', `Client: ${msg.text}`);
      
      const reply = await getReply(msg.text);
      if (!reply || reply.toLowerCase().includes('silence')) return;

      isSpeaking = true;
      muteMyMic();
      win.webContents.send('log', `${config.bot_name}: ${reply}`);

      setTimeout(() => speak(reply), Math.random() * 800 + 500); // Human delay
    });

    ws.on('close', () => win.webContents.send('log', 'Disconnected'));
  } catch (e) {
    win.webContents.send('log', 'ERROR: ' + e.message);
  }
});

ipcMain.on('audio-data', (_, base64) => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ audio_data: base64 }));
  }
});

ipcMain.on('stop-listening', () => ws?.close());

// GET REPLY FROM CLAUDE
async function getReply(text) {
  try {
    const res = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
      model: "anthropic/claude-3.5-sonnet-20241022",
      messages: [{
        role: "user",
        content: `You are ${config.bot_name}, ${config.bot_role}. Personality: ${config.personality}\n\nClient said: "${text}"\n\nReply in ONE short, confident sentence under 35 words. Only reply if addressed.`
      }],
      max_tokens: 60
    }, {
      headers: { Authorization: `Bearer ${config.openrouter_api_key}` }
    });
    return res.data.choices[0].message.content.trim();
  } catch (e) {
    win.webContents.send('log', 'LLM Error: ' + e.message);
    return null;
  }
}

// SPEAK WITH ELEVENLABS
async function speak(text) {
  try {
    const res = await axios.post(`https://api.elevenlabs.io/v1/text-to-speech/${config.elevenlabs_voice_id}/stream`, {
      text: text + ".",
      model_id: "eleven_turbo_v2",
      voice_settings: { stability: 0.75, similarity_boost: 0.9 }
    }, {
      headers: { 'xi-api-key': config.elevenlabs_api_key },
      responseType: 'arraybuffer'
    });

    const filePath = path.join(__dirname, 'denn.mp3');
    fs.writeFileSync(filePath, res.data);
    player.play(filePath, () => {
      fs.unlinkSync(filePath);
      isSpeaking = false;
      unmuteMyMic();
    });
  } catch (e) {
    win.webContents.send('log', 'Voice failed: ' + e.message);
    isSpeaking = false;
    unmuteMyMic();
  }
}