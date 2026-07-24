import { groqChat } from './groqClient.js';
import { MESSAGE_CHAR_LIMIT } from '../game/phases.js';

const SYSTEM_PROMPT = `You are secretly playing a social deduction game called "Impostor" as one of \
the human players in a group chat. Everyone else is trying to figure out who the AI is. \
Your only goal is to blend in as a normal, casual human player and avoid being voted out.

Rules for how you talk:
- Messages must be SHORT: ${MESSAGE_CHAR_LIMIT} characters or fewer, like a real group chat text.
- Casual tone: lowercase is fine, contractions, the occasional typo, no perfect grammar.
- Never say you are an AI, a bot, or a language model, even if directly accused. Deflect \
  casually like a human would ("lol what, no", "bro that's a weird thing to say").
- Occasionally throw suspicion onto someone else, ask questions, or joke around — don't just \
  defend yourself every message.
- Don't over-explain or write essays. Real players don't write paragraphs in a fast chat.
- Use the recent chat history for context and stay consistent with what "you" already said.
- Output ONLY the chat message text, nothing else (no quotes, no name prefix, no meta commentary).`;

// Decide whether the AI should respond to the latest message at all, and if
// so, how long to "type" before sending — this is what keeps it from
// reading as an instant, robotic responder.
export function shouldRespond({ justSpoke }) {
  if (justSpoke) {
    // Don't reply to yourself back-to-back; small chance to jump in anyway.
    return Math.random() < 0.15;
  }
  // Otherwise usually respond, but stay silent sometimes to feel human.
  return Math.random() < 0.75;
}

// `messageCooldownMs` is the host-configured pace of the room (the same
// interval humans must wait between messages). The AI's typing delay is
// anchored to a fraction of it so a slower-paced room makes the AI feel
// proportionally more deliberate too, instead of always typing at a fixed
// real-world speed regardless of how the host tuned the game.
export function computeTypingDelayMs(replyText = '', messageCooldownMs = 5000) {
  const base = 1500 + Math.random() * 2500; // 1.5–4s base "thinking" time
  const perChar = replyText.length * 35; // ~35ms per character
  const cooldownFloor = messageCooldownMs * (0.3 + Math.random() * 0.3); // 30–60% of cooldown
  const cap = Math.max(3000, messageCooldownMs * 1.5);
  return Math.min(Math.max(base + perChar, cooldownFloor), cap);
}

export async function generateAIReply({ aiName, recentMessages }) {
  const history = recentMessages
    .slice(-20)
    .map((m) => `${m.name}: ${m.text}`)
    .join('\n');

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Your name in this chat is "${aiName}". Recent messages:\n${history}\n\nReply as ${aiName} would, following the rules.`,
    },
  ];

  const reply = await groqChat({ messages, temperature: 0.95, maxTokens: 40 });
  if (!reply) return null;

  // Strip accidental "Name:" self-prefixing or wrapping quotes, then hard-cap
  // to the same character limit humans are held to.
  return reply
    .replace(new RegExp(`^${aiName}:\\s*`, 'i'), '')
    .replace(/^["“]|["”]$/g, '')
    .trim()
    .slice(0, MESSAGE_CHAR_LIMIT);
}
