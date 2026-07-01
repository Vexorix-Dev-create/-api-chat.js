export default async function handler(req, res) {
  try {
    const { messages, system, whisper, audioBase64 } = req.body;
    const OR_KEY = process.env.OPENROUTER_KEY;
    const GROQ_KEY = process.env.GROQ_KEY;

    // 1. VOICE -> TEKS pake Groq Whisper
    if (whisper && audioBase64) {
      const form = new FormData();
      const blob = new Blob([Buffer.from(audioBase64, 'base64')], { type: 'audio/webm' });
      form.append('file', blob, 'audio.webm');
      form.append('model', 'whisper-large-v3');

      const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${GROQ_KEY}` },
        body: form
      });
      const data = await r.json();
      return res.json({ text: data.text || '' });
    }

    // 2. CHAT AI pake OpenRouter
    const model = req.body.mode === '2.1'? 'openai/gpt-oss-20b'
                : req.body.mode === '2.5'? 'qwen/qwen3-32b'
                : req.body.mode === '3.5'? 'openai/gpt-oss-120b'
                : 'openai/gpt-4o'; // 4.1

    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OR_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://zyxmind.vercel.app', // ganti domain lu
        'X-Title': 'ZyxMind AI'
      },
      body: JSON.stringify({
        model: model,
        messages: [{ role: 'system', content: system },...messages]
      })
    });
    const data = await r.json();
    if (data.error) throw new Error(data.error.message);
    return res.json({ content: [{ text: data.choices[0].message.content }] });

  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
        }
