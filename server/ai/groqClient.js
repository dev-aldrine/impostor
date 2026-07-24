// Groq chat-completions wrapper with round-robin key rotation and failover.
// On a rate-limit (429) or auth/quota error, the offending key is put on a
// cooldown timer and the request is retried with the next available key.
// If every key is unavailable, callers get a null result and should treat
// that as "the AI stays quiet this turn" rather than crashing the game.

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const COOLDOWN_MS = 60 * 1000; // assume a rate-limited key recovers after 1 min

function loadKeys() {
  const raw = process.env.GROQ_API_KEYS ?? '';
  const keys = raw.split(',').map((k) => k.trim()).filter(Boolean);
  if (keys.length === 0) {
    console.warn('[groqClient] No GROQ_API_KEYS configured — AI will stay silent.');
  }
  return keys;
}

const keys = loadKeys();
const cooldownUntil = new Map(); // key -> timestamp
let cursor = 0;

function availableKeys() {
  const now = Date.now();
  return keys.filter((k) => (cooldownUntil.get(k) ?? 0) <= now);
}

function nextKey() {
  const usable = availableKeys();
  if (usable.length === 0) return null;
  cursor = (cursor + 1) % usable.length;
  return usable[cursor % usable.length];
}

function markCooldown(key) {
  cooldownUntil.set(key, Date.now() + COOLDOWN_MS);
}

export async function groqChat({ messages, model, temperature = 0.9, maxTokens = 120 }) {
  const usable = availableKeys();
  if (usable.length === 0) {
    console.warn('[groqClient] All keys exhausted or cooling down.');
    return null;
  }

  let lastError = null;

  for (let attempt = 0; attempt < usable.length; attempt++) {
    const key = nextKey() ?? usable[attempt];
    try {
      const res = await fetch(GROQ_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model ?? process.env.GROQ_MODEL ?? 'llama-3.1-8b-instant',
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
      });

      if (res.status === 429 || res.status === 401 || res.status === 403) {
        markCooldown(key);
        lastError = new Error(`Groq key rejected with status ${res.status}`);
        continue; // try next key
      }

      if (!res.ok) {
        lastError = new Error(`Groq request failed: ${res.status} ${await res.text()}`);
        continue;
      }

      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      return text || null;
    } catch (err) {
      lastError = err;
      // Network-level failure — try the next key rather than giving up.
    }
  }

  console.error('[groqClient] All keys failed for this request.', lastError?.message);
  return null;
}

export function keyPoolStatus() {
  const now = Date.now();
  return keys.map((k, i) => ({
    index: i,
    onCooldown: (cooldownUntil.get(k) ?? 0) > now,
  }));
}
