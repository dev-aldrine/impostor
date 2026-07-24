import { publicRoomState, makePlayerId } from './game/room.js';
import { MESSAGE_CHAR_LIMIT, clampGameSettings } from './game/phases.js';
import {
  DEBATE_PHASES,
  clampDebateSettings,
  sideOf,
  canStartDebate,
  bothSidesReady,
} from './game/debate.js';

// Per-room timers for the debate mode's own phase transitions, kept
// separate from the impostor mode's timer maps in socket.js.
const prepTimers = new Map(); // code -> Timeout
const debateTimers = new Map(); // code -> Timeout

function clearPrepTimer(code) {
  const t = prepTimers.get(code);
  if (t) {
    clearTimeout(t);
    prepTimers.delete(code);
  }
}

function clearDebateTimer(code) {
  const t = debateTimers.get(code);
  if (t) {
    clearTimeout(t);
    debateTimers.delete(code);
  }
}

function broadcastDebateState(io, room) {
  const state = publicRoomState(room);
  io.to(room.code).emit('room:state', state);
  io.to(spectatorRoomName(room.code)).emit('room:state', state);
}

function spectatorRoomName(code) {
  return `${code}:spectators`;
}

// Moves a debate room from PREP into the merged DEBATE phase. Previous
// per-side prep chats are discarded (not carried into the new session) —
// only the merged debateMessages log exists from this point on.
async function enterDebatePhase(io, store, code) {
  const room = await store.getRoom(code);
  if (!room || room.gameMode !== 'debate' || room.debate.phase !== DEBATE_PHASES.PREP) return;

  clearPrepTimer(code);
  room.debate.phase = DEBATE_PHASES.DEBATE;
  room.debate.debateEndsAt = Date.now() + room.debate.debateDurationMs;
  await store.saveRoom(room);

  io.to(code).emit('debate:phase', { phase: DEBATE_PHASES.DEBATE, debateEndsAt: room.debate.debateEndsAt });
  broadcastDebateState(io, room);

  clearDebateTimer(code);
  debateTimers.set(code, setTimeout(() => endDebate(io, store, code), room.debate.debateDurationMs));
}

async function endDebate(io, store, code) {
  clearDebateTimer(code);
  const room = await store.getRoom(code);
  if (!room || room.gameMode !== 'debate' || room.debate.phase !== DEBATE_PHASES.DEBATE) return;

  room.debate.phase = DEBATE_PHASES.ENDED;
  await store.saveRoom(room);

  io.to(code).emit('debate:phase', { phase: DEBATE_PHASES.ENDED });
  broadcastDebateState(io, room);
}

export function registerDebateSocketHandlers(io, socket, store) {
  socket.on('debate:pickSide', async ({ code, side }, ack) => {
    const room = await store.getRoom(code);
    if (!room || room.gameMode !== 'debate') return ack?.({ ok: false, error: 'Not a debate room.' });
    if (room.debate.phase !== DEBATE_PHASES.PICKING) return ack?.({ ok: false, error: 'Sides are locked.' });

    const playerId = socket.data.playerId;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return ack?.({ ok: false, error: 'Not in this room.' });
    if (player.isHost) return ack?.({ ok: false, error: 'The host does not pick a side.' });

    const sideKey = side === 'B' ? 'B' : 'A';
    const otherKey = sideKey === 'A' ? 'B' : 'A';

    room.debate.sides.A.playerIds = room.debate.sides.A.playerIds.filter((id) => id !== playerId);
    room.debate.sides.B.playerIds = room.debate.sides.B.playerIds.filter((id) => id !== playerId);
    room.debate.sides[sideKey].playerIds.push(playerId);
    room.debate.readyVotes[otherKey].delete(playerId);

    await store.saveRoom(room);
    ack?.({ ok: true });
    broadcastDebateState(io, room);
  });

  socket.on('debate:start', async ({ code, prepDurationMs, debateDurationMs, messageCooldownMs }, ack) => {
    const room = await store.getRoom(code);
    if (!room || room.gameMode !== 'debate') return ack?.({ ok: false, error: 'Not a debate room.' });
    if (socket.data.playerId !== room.hostId) return ack?.({ ok: false, error: 'Only the host can start.' });
    if (room.debate.phase !== DEBATE_PHASES.PICKING) return ack?.({ ok: false, error: 'Already started.' });
    if (!canStartDebate(room.debate)) return ack?.({ ok: false, error: 'Both sides need at least one player.' });

    const { prepDurationMs: prep, debateDurationMs: debate } = clampDebateSettings({ prepDurationMs, debateDurationMs });
    room.debate.prepDurationMs = prep;
    room.debate.debateDurationMs = debate;
    room.settings = clampGameSettings({ messageCooldownMs, chatDurationMs: prep });

    room.debate.phase = DEBATE_PHASES.PREP;
    room.debate.prepEndsAt = Date.now() + prep;
    await store.saveRoom(room);

    ack?.({ ok: true });
    io.to(code).emit('debate:phase', { phase: DEBATE_PHASES.PREP, prepEndsAt: room.debate.prepEndsAt });
    broadcastDebateState(io, room);

    clearPrepTimer(code);
    prepTimers.set(code, setTimeout(() => enterDebatePhase(io, store, code), prep));
  });

  socket.on('debate:prepChat:send', async ({ text }, ack) => {
    const code = socket.data.roomCode;
    const room = code && (await store.getRoom(code));
    if (!room || room.gameMode !== 'debate' || room.debate.phase !== DEBATE_PHASES.PREP) return ack?.({ ok: false });

    const playerId = socket.data.playerId;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return ack?.({ ok: false });

    const sideKey = sideOf(room.debate, playerId);
    if (!sideKey) return ack?.({ ok: false, error: 'Pick a side first.' });

    const trimmed = String(text || '').trim().slice(0, MESSAGE_CHAR_LIMIT);
    if (!trimmed) return ack?.({ ok: false });

    const now = Date.now();
    const readyAt = (player.lastMessageAt || 0) + room.settings.messageCooldownMs;
    if (now < readyAt) return ack?.({ ok: false, error: 'cooldown', retryAt: readyAt });

    player.lastMessageAt = now;
    const message = {
      id: makePlayerId(),
      playerId: player.id,
      name: player.nickname ?? player.name,
      color: player.color,
      side: sideKey,
      text: trimmed,
      at: now,
    };
    room.debate.prepMessages[sideKey].push(message);
    await store.saveRoom(room);

    io.to(code).emit(`debate:prepMessage:${sideKey}`, message);
    io.to(spectatorRoomName(code)).emit(`debate:prepMessage:${sideKey}`, message);
    ack?.({ ok: true, retryAt: now + room.settings.messageCooldownMs });
  });

  socket.on('debate:ready', async (_payload, ack) => {
    const code = socket.data.roomCode;
    const room = code && (await store.getRoom(code));
    if (!room || room.gameMode !== 'debate' || room.debate.phase !== DEBATE_PHASES.PREP) return ack?.({ ok: false });

    const playerId = socket.data.playerId;
    const sideKey = sideOf(room.debate, playerId);
    if (!sideKey) return ack?.({ ok: false, error: 'Pick a side first.' });

    room.debate.readyVotes[sideKey].add(playerId);
    await store.saveRoom(room);

    ack?.({ ok: true });
    broadcastDebateState(io, room);

    if (bothSidesReady(room.debate)) {
      await enterDebatePhase(io, store, code);
    }
  });

  socket.on('debate:chat:send', async ({ text }, ack) => {
    const code = socket.data.roomCode;
    const room = code && (await store.getRoom(code));
    if (!room || room.gameMode !== 'debate' || room.debate.phase !== DEBATE_PHASES.DEBATE) return ack?.({ ok: false });

    const playerId = socket.data.playerId;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return ack?.({ ok: false });

    const trimmed = String(text || '').trim().slice(0, MESSAGE_CHAR_LIMIT);
    if (!trimmed) return ack?.({ ok: false });

    const now = Date.now();
    const readyAt = (player.lastMessageAt || 0) + room.settings.messageCooldownMs;
    if (now < readyAt) return ack?.({ ok: false, error: 'cooldown', retryAt: readyAt });

    player.lastMessageAt = now;
    const message = {
      id: makePlayerId(),
      playerId: player.id,
      name: player.nickname ?? player.name,
      color: player.color,
      side: sideOf(room.debate, playerId),
      text: trimmed,
      at: now,
    };
    room.debate.debateMessages.push(message);
    await store.saveRoom(room);

    io.to(code).emit('debate:chatMessage', message);
    io.to(spectatorRoomName(code)).emit('debate:chatMessage', message);
    ack?.({ ok: true, retryAt: now + room.settings.messageCooldownMs });
  });

  // Spectators never join as a player — they authenticate with the room's
  // shared password and get dropped into a read-only broadcast group that
  // receives both sides' prep chats plus the merged debate chat.
  socket.on('debate:spectate', async ({ code, password }, ack) => {
    const roomCode = String(code || '').trim().toUpperCase();
    const room = await store.getRoom(roomCode);
    if (!room || room.gameMode !== 'debate') return ack?.({ ok: false, error: 'Not a debate room.' });
    if (String(password || '').trim() !== room.debate.spectatorPassword) {
      return ack?.({ ok: false, error: 'Incorrect password.' });
    }

    socket.join(spectatorRoomName(roomCode));
    socket.data.roomCode = roomCode;
    socket.data.isSpectator = true;

    ack?.({
      ok: true,
      code: roomCode,
      state: publicRoomState(room),
      prepMessages: room.debate.prepMessages,
    });
  });
}
