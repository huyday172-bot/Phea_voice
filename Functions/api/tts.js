```javascript title="functions/api/tts.js"
const STYLES = {
  young: 'Read this Khmer narration as a friendly, energetic 18-year-old young Cambodian speaking naturally to friends on YouTube, youthful bright voice, natural pace:\n',
  narrator: 'Read this Khmer narration as a calm, warm Cambodian storyteller, clear and natural pace:\n'
};

export async function onRequestPost({ request, env }) {
  const { text, voice, style, password } = await request.json();
  if (password !== env.APP_PASSWORD) return new Response('ពាក្យសម្ងាត់ខុស', { status: 401 });
  if (!text || text.length > 2000) return new Response('អត្ថបទទទេ ឬវែងពេក', { status: 400 });

  const voiceName = ['Orus', 'Leda'].includes(voice) ? voice : 'Orus';
  const model = env.TTS_MODEL || 'gemini-3.8-flash-lite-tts';
  const body = {
    contents: [{ parts: [{ text: (STYLES[style] || STYLES.young) + text }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
    }
  };

  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify(body)
  });
  if (!r.ok) return new Response(await r.text(), { status: r.status });

  const d = await r.json();
  const b64 = d.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!b64) return new Response('មិនមានសំឡេងត្រឡប់មកវិញ', { status: 502 });

  const pcm = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  return new Response(toWav(pcm), { headers: { 'Content-Type': 'audio/wav' } });
}

// Gemini returns raw PCM 24 kHz mono 16-bit; add a WAV header
function toWav(pcm, rate = 24000) {
  const h = new DataView(new ArrayBuffer(44));
  const w = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); h.setUint32(4, 36 + pcm.length, true); w(8, 'WAVE');
  w(12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
  h.setUint32(24, rate, true); h.setUint32(28, rate * 2, true);
  h.setUint16(32, 2, true); h.setUint16(34, 16, true);
  w(36, 'data'); h.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length);
  out.set(new Uint8Array(h.buffer)); out.set(pcm, 44);
  return out;
}
```
