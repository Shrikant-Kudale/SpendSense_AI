// AI gateway: Pollinations (free, no key) with automatic fallbacks. Never throws to callers that use aiTry().
const MODEL = process.env.POLLINATIONS_MODEL || 'openai';
function endpoints() {
  const list = [];
  if (process.env.OPENAI_COMPAT_BASE_URL) list.push({ name: 'free-router', url: process.env.OPENAI_COMPAT_BASE_URL.replace(/\/$/, '') + '/chat/completions', key: process.env.OPENAI_COMPAT_API_KEY, model: process.env.OPENAI_COMPAT_MODEL || 'openai/gpt-oss-20b:free' });
  const pk = process.env.POLLINATIONS_API_KEY;
  list.push({ name: 'pollinations', url: 'https://gen.pollinations.ai/v1/chat/completions', key: pk, model: MODEL });
  list.push({ name: 'pollinations-legacy', url: 'https://text.pollinations.ai/openai', key: pk, model: MODEL });
  return list;
}
async function post(ep, body, timeoutMs) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(ep.url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', ...(ep.key ? { Authorization: `Bearer ${ep.key}` } : {}) }, body: JSON.stringify({ ...body, model: ep.model }) });
    if (!res.ok) throw new Error(`${ep.name} HTTP ${res.status}`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text || typeof text !== 'string') throw new Error(`${ep.name} empty response`);
    return text.trim();
  } finally { clearTimeout(t); }
}
async function getFallback(messages, timeoutMs) {
  const prompt = messages.map((m) => `${m.role === 'system' ? 'Instructions' : m.role}: ${m.content}`).join('\n').slice(0, 6000);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const url = `https://gen.pollinations.ai/text/${encodeURIComponent(prompt)}?model=${MODEL}` + (process.env.POLLINATIONS_API_KEY ? `&key=${process.env.POLLINATIONS_API_KEY}` : '');
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error('pollinations-get HTTP ' + res.status);
    const text = (await res.text()).trim();
    if (!text) throw new Error('pollinations-get empty');
    return text;
  } finally { clearTimeout(t); }
}
/** Returns { text, provider }. Throws if every provider fails. */
export async function aiChat(messages, { temperature = 0.3, timeoutMs = 20000, json = false } = {}) {
  const errors = [];
  for (const ep of endpoints()) {
    try { return { text: await post(ep, { messages, temperature, ...(json ? { response_format: { type: 'json_object' } } : {}) }, timeoutMs), provider: ep.name }; }
    catch (e) { errors.push(e.message); }
  }
  try { return { text: await getFallback(messages, timeoutMs), provider: 'pollinations-get' }; } catch (e) { errors.push(e.message); }
  throw new Error('All AI providers failed: ' + errors.join(' | '));
}
export async function aiTry(messages, opts) { try { return await aiChat(messages, opts); } catch (e) { console.warn(e.message); return null; } }
export function extractJson(text) {
  if (!text) return null;
  const t = text.replace(/```json|```/gi, '');
  for (const [o, c] of [['{', '}'], ['[', ']']]) {
    const a = t.indexOf(o), b = t.lastIndexOf(c);
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  }
  return null;
}
