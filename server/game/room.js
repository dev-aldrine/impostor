import { randomUUID } from 'node:crypto';
import { CHAT_DURATION_MS_DEFAULT, MESSAGE_COOLDOWN_MS_DEFAULT } from './phases.js';
import { publicDebateState } from './debate.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I ambiguity
const CODE_LENGTH = 5;
const MIN_HUMANS_TO_START = 3;

// Host-only admin bypass: joining with a name like "$_ai_mel" secretly casts
// that human player as the impostor (no synthetic Groq-driven AI is added
// for that room). The prefix is stripped everywhere the name is shown —
// including the lobby — so nothing gives it away.
const HUMAN_IMPOSTOR_PREFIX = '$_ai_';

export function parseHumanImpostorName(rawName) {
  const trimmed = String(rawName || '').trim();
  if (!trimmed.toLowerCase().startsWith(HUMAN_IMPOSTOR_PREFIX)) return null;
  const stripped = trimmed.slice(HUMAN_IMPOSTOR_PREFIX.length).trim();
  return stripped || 'Player';
}

export function generateCode() {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export async function createUniqueCode(store) {
  let code = generateCode();
  let attempts = 0;
  while (await store.hasRoom(code)) {
    code = generateCode();
    if (++attempts > 25) throw new Error('Could not allocate a unique room code');
  }
  return code;
}

export function newPlayer({ id, name, socketId, isHost = false, isAI = false, isHumanImpostor = false }) {
  return {
    id,
    name, // real typed name (prefix already stripped) — shown only in the lobby
    nickname: null, // assigned food nickname — shown during chat/vote/reveal
    color: null,
    socketId,
    isHost,
    isAI,
    isHumanImpostor, // a real human secretly playing as the impostor slot
    connected: true,
    alive: true,
    lastMessageAt: 0,
  };
}

export function newRoom({ code, host, gameMode = 'impostor' }) {
  return {
    code,
    gameMode, // 'impostor' | 'debate'
    hostId: host.id,
    phase: 'lobby', // lobby | chat | vote | reveal (impostor mode's own phases)
    players: [host],
    messages: [],
    votes: {}, // voterId -> targetId
    aiPlayerId: null,
    chatEndsAt: null,
    voteEndsAt: null,
    settings: {
      chatDurationMs: CHAT_DURATION_MS_DEFAULT,
      messageCooldownMs: MESSAGE_COOLDOWN_MS_DEFAULT,
    },
    debate: null, // populated by newDebateState() when gameMode === 'debate'
    createdAt: Date.now(),
  };
}

export function canStart(room) {
  const humanCount = room.players.filter((p) => !p.isAI).length;
  return humanCount >= MIN_HUMANS_TO_START;
}

export function publicRoomState(room) {
  // Never leak which player is the AI to the client. Once nicknames are
  // assigned (game started), the display name is always the food nickname
  // — real names are only ever shown in the lobby. Debate rooms get their
  // richer `debate` field attached here too, so every broadcaster (both
  // socket.js and debateSocket.js) sends a consistent, complete shape —
  // no caller needs to remember to compose it separately.
  return {
    code: room.code,
    gameMode: room.gameMode,
    hostId: room.hostId,
    phase: room.phase,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.nickname ?? p.name,
      color: p.color,
      isHost: p.isHost,
      connected: p.connected,
      alive: p.alive,
    })),
    messages: room.messages,
    chatEndsAt: room.chatEndsAt,
    voteEndsAt: room.voteEndsAt,
    voteCount: Object.keys(room.votes).length,
    votersNeeded: room.players.filter((p) => p.alive && !p.isAI).length,
    settings: room.settings,
    debate: room.gameMode === 'debate' && room.debate ? publicDebateState(room) : undefined,
  };
}

export function makePlayerId() {
  return randomUUID();
}

export { MIN_HUMANS_TO_START };
