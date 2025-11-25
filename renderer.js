const { ipcRenderer } = require('electron');
let logs = [];

function render() {
  document.getElementById('app').innerHTML = `
    <div style="background:#000;color:#0f0;font-family:Consolas;padding:20px;height:100vh;display:flex;flex-direction:column">
      <h1 style="margin:0">MINICLAY AI — DENN v2</h1>
      <p style="margin:5px 0 15px;font-size:14px">Technical Co-founder & CTO</p>
      <button onclick="toggle()" style="padding:20px;font-size:32px;border:none;cursor:pointer;border-radius:12px;margin:10px 0;
        background:${logs.some(l=>'Listening' in l)?'#ff0066':'#00ff00'};color:#000;font-weight:bold">
        ${logs.some(l=>'Listening' in l) ? 'STOP DENN' : 'START DENN'}
      </button>
      <div style="flex:1;overflow:auto;background:#111;padding:15px;border-radius:12px;font-size:13px;line-height:1.6">
        ${logs.map(l => `<div>${l}</div>`).join('')}
      </div>
    </div>
  `;
  const container = document.querySelector('div[style*="overflow"]');
  if (container) container.scrollTop = container.scrollHeight;
}

function log(text) {
  logs.push(`<span style="color:#0f0">[${new Date().toLocaleTimeString()}]</span> ${text}`);
  if (logs.length > 80) logs.shift();
  render();
}

async function toggle() {
  if (logs.some(l => l.includes('Listening'))) {
    ipcRenderer.send('stop-listening');
    log('Denn stopped');
  } else {
    ipcRenderer.send('start-listening');
    log('Starting audio capture...');
    await startAudioCapture();
  }
  render();
}

async function startAudioCapture() {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const vbDevice = devices.find(d => 
      d.kind === 'audioinput' && 
      (d.label.toLowerCase().includes('cable output') || 
       d.label.toLowerCase().includes('vb-audio') || 
       d.label.toLowerCase().includes('stereo mix'))
    );

    if (!vbDevice) {
      log('VB-CABLE NOT FOUND — Install from vb-audio.com/Cable');
      return;
    }

    log(`Capturing from: ${vbDevice.label}`);

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: { exact: vbDevice.deviceId },
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        sampleRate: 16000,
        channelCount: 1
      }
    });

    const audioContext = new AudioContext({ sampleRate: 16000 });
    const source = audioContext.createMediaStreamSource(stream);
    const processor = audioContext.createScriptProcessor(4096, 1, 1);
    source.connect(processor);
    processor.connect(audioContext.destination);

    processor.onaudioprocess = (e) => {
      const input = e.inputBuffer.getChannelData(0);
      const pcm16 = new Int16Array(input.length);
      for (let i = 0; i < input.length; i++) {
        pcm16[i] = Math.max(-1, Math.min(1, input[i])) * 0x7FFF;
      }
      const base in PCM 16-bit format
      const base64 = btoa(String.fromCharCode(...new Uint8Array(pcm16.buffer)));
      ipcRenderer.send('audio-data', base64);
    };

    log('Listening via VB-Cable — Say "Hey Denn"');
  } catch (e) {
    log('Audio error: ' + e.message);
  }
}

ipcRenderer.on('log', (_, text) => log(text));

render();
window.toggle = toggle;