# 🎯 MinClay AI - Stealth Sales Teammate

Your invisible AI co-founder for Zoom calls.

## 📦 Quick Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Get API Keys

- **AssemblyAI**: https://www.assemblyai.com/ (Free 5 hours/month)
- **OpenRouter**: https://openrouter.ai/ ($5 credit)
- **ElevenLabs**: https://elevenlabs.io/ (Free 10k chars/month)

### 3. Configure

Edit `config.json` with your API keys:
```json
{
  "bot_name": "Denn",
  "bot_role": "Technical Co-founder",
  "assemblyai_api_key": "YOUR_KEY_HERE",
  "openrouter_api_key": "YOUR_KEY_HERE",
  "elevenlabs_api_key": "YOUR_KEY_HERE"
}
```

### 4. Run
```bash
npm start
```

## 🎬 How to Use

1. **Join Zoom with 2 accounts**:
   - Main account (you)
   - Bot account renamed to "Denn" (unmuted)

2. **Launch MinClay AI**

3. **Click START**

4. **Talk naturally** - your AI teammate responds in 2-4 seconds!

## 🔧 Troubleshooting

- **No audio**: Check microphone permissions
- **Bot not responding**: Verify API keys in config.json
- **High latency**: Check internet connection

## 📝 License

MIT
```

---

## **.gitignore**
```
node_modules/
dist/
build/
*.log
.DS_Store
config.json
*.mp3