import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Small state-machine helpers. Kept as plain functions (not a class) since
// room objects are plain JSON living in the store.

export const PHASES = Object.freeze({
  LOBBY: 'lobby',
  CHAT: 'chat',
  VOTE: 'vote',
  REVEAL: 'reveal',
});

export const CHAT_DURATION_MS_DEFAULT = 4 * 60 * 1000; // 4 minutes
export const CHAT_DURATION_MS_MIN = 1 * 60 * 1000;
export const CHAT_DURATION_MS_MAX = 10 * 60 * 1000;

export const MESSAGE_COOLDOWN_MS_DEFAULT = 5 * 1000;
export const MESSAGE_COOLDOWN_MS_MIN = 2 * 1000;
export const MESSAGE_COOLDOWN_MS_MAX = 30 * 1000;

export const VOTE_DURATION_MS = 60 * 1000; // 1 minute to cast votes

export const MESSAGE_CHAR_LIMIT = 50;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FOOD_NAMES = JSON.parse(
  readFileSync(path.join(__dirname, '..', 'data', 'foodNames.json'), 'utf-8')
);

// Fixed set of theme colors (matching the neobrutalist palette) that get
// assigned to players alongside their nickname — reused for player chips
// and chat bubbles so a player's color stays consistent everywhere.
export const PLAYER_COLORS = ['mint', 'yolk', 'grape', 'cherry'];

// Assigns every player (human + AI) a random, non-repeating food nickname
// and a color from the fixed palette (colors repeat once players > palette
// size, which is fine — it's not a uniqueness guarantee, just variety).
export function assignNicknamesAndColors(players) {
  const pool = [...FOOD_NAMES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return players.map((p, i) => ({
    ...p,
    nickname: pool[i % pool.length],
    color: PLAYER_COLORS[i % PLAYER_COLORS.length],
  }));
}

export function clampGameSettings({ chatDurationMs, messageCooldownMs }) {
  const duration = Math.min(
    CHAT_DURATION_MS_MAX,
    Math.max(CHAT_DURATION_MS_MIN, Number(chatDurationMs) || CHAT_DURATION_MS_DEFAULT)
  );
  const cooldown = Math.min(
    MESSAGE_COOLDOWN_MS_MAX,
    Math.max(MESSAGE_COOLDOWN_MS_MIN, Number(messageCooldownMs) || MESSAGE_COOLDOWN_MS_DEFAULT)
  );
  return { chatDurationMs: duration, messageCooldownMs: cooldown };
}
