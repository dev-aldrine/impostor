import { memoryStore as store } from './store/memoryStore.js';
import {
  createUniqueCode,
  newPlayer,
  newRoom,
  canStart,
  publicRoomState,
  makePlayerId,
  parseHumanImpostorName,
} from './game/room.js';
import {
  PHASES,
  VOTE_DURATION_MS,
  MESSAGE_CHAR_LIMIT,
  assignNicknamesAndColors,
  clampGameSettings,
} from './game/phases.js';
import { allAliveHaveVoted, resolveVote } from './game/voting.js';
import { shouldRespond, computeTypingDelayMs, generateAIReply } from './ai/persona.js';
import { newDebateState } from './game/debate.js';
import { registerDebateSocketHandlers } from './debateSocket.js';

// Track pending "AI reply" timers per room so we can cancel/replace them
// (e.g. if the chat phase ends before a scheduled reply fires).
const aiTimers = new Map(); // code -> Timeout

// Tracks whether an AI reply pipeline (thinking -> generating -> typing) is
// currently in flight for a room. A setTimeout handle alone isn't enough to
// prevent overlap: once the callback starts running it's no longer
// cancellable via clearTimeout, so without this flag two messages arriving
// close together could each kick off their own reply and the AI would talk
// over itself — an easy tell that gives away the impostor.
const aiBusy = new Set(); // codes with an in-flight reply pipeline

function broadcastState(io, room) {
  io.to(room.code).emit('room:state', publicRoomState(room));
}

function clearAiTimer(code) {
  const t = aiTimers.get(code);
  if (t) {
    clearTimeout(t);
    aiTimers.delete(code);
  }
  aiBusy.delete(code);
}

const voteTimers = new Map(); // code -> Timeout

function clearVoteTimer(code) {
  const t = voteTimers.get(code);
  if (t) {
    clearTimeout(t);
    voteTimers.delete(code);
  }
}

const chatTimers = new Map(); // code -> Timeout

function clearChatTimer(code) {
  const t = chatTimers.get(code);
  if (t) {
    clearTimeout(t);
    chatTimers.delete(code);
  }
}

function scheduleChatTimeout(io, code, durationMs) {
  clearChatTimer(code);
  chatTimers.set(code, setTimeout(() => enterVotePhase(io, code), durationMs));
}

// Moves a room from CHAT into VOTE and arms the vote-expiry timer.
async function enterVotePhase(io, code) {
  const room = await store.getRoom(code);
  if (!room || room.phase !== PHASES.CHAT) return;

  room.phase = PHASES.VOTE;
  room.voteEndsAt = Date.now() + VOTE_DURATION_MS;
  await store.saveRoom(room);

  clearAiTimer(code);
  clearChatTimer(code);
  io.to(code).emit('phase:vote', { voteEndsAt: room.voteEndsAt });
  broadcastState(io, room);

  clearVoteTimer(code);
  voteTimers.set(code, setTimeout(() => finishVoting(io, code), VOTE_DURATION_MS));
}

// Resolves the current vote (whoever has been voted for so far) and moves
// the room to REVEAL. Used both when every human has voted and when the
// vote timer runs out with stragglers who never cast a ballot.
async function finishVoting(io, code) {
  clearVoteTimer(code);
  const room = await store.getRoom(code);
  if (!room || room.phase !== PHASES.VOTE) return;

  const result = resolveVote(room);
  if (!result) {
    // Nobody voted at all — nothing to reveal, just send everyone back to chat.
    room.phase = PHASES.CHAT;
    room.chatEndsAt = Date.now() + room.settings.chatDurationMs;
    room.votes = {};
    await store.saveRoom(room);
    io.to(code).emit('phase:chat', { chatEndsAt: room.chatEndsAt });
    broadcastState(io, room);
    scheduleChatTimeout(io, code, room.settings.chatDurationMs);
    return;
  }

  const votedOutPlayer = room.players.find((p) => p.id === result.votedOutId);
  if (votedOutPlayer) votedOutPlayer.alive = false;
  room.phase = PHASES.REVEAL;
  await store.saveRoom(room);

  io.to(code).emit('phase:reveal', result);
  broadcastState(io, room);
}

async function maybeScheduleAIReply(io, code) {
  if (aiBusy.has(code)) return; // already composing a reply — don't stack another

  const room = await store.getRoom(code);
  if (!room || room.phase !== PHASES.CHAT || !room.aiPlayerId) return;

  const aiPlayer = room.players.find((p) => p.id === room.aiPlayerId);
  if (!aiPlayer || !aiPlayer.alive) return;

  // The AI is held to the same per-player message cooldown humans are —
  // it can't reply faster than the host's configured pace allows.
  const readyAt = aiPlayer.lastMessageAt + room.settings.messageCooldownMs;
  if (Date.now() < readyAt) return;

  const lastMessage = room.messages[room.messages.length - 1];
  const justSpoke = lastMessage?.playerId === room.aiPlayerId;
  if (!shouldRespond({ justSpoke })) return;

  clearAiTimer(code);
  aiBusy.add(code);

  // "Thinking" delay before we even know the reply text, then a further
  // typing delay scaled to the reply length once generated. The messages
  // considered are snapshotted at send-time so a reply always reacts to
  // "the chat as it looked when triggered", not to messages that arrive
  // mid-thought (those queue up naturally as the next trigger instead).
  const messagesAtTrigger = room.messages;

  const timer = setTimeout(async () => {
    try {
      const freshRoom = await store.getRoom(code);
      if (!freshRoom || freshRoom.phase !== PHASES.CHAT) return;

      io.to(code).emit('ai:typing', { typing: true });
      const reply = await generateAIReply({
        aiName: aiPlayer.nickname,
        recentMessages: messagesAtTrigger,
      });
      if (!reply) {
        io.to(code).emit('ai:typing', { typing: false });
        return;
      }

      const extraDelay = computeTypingDelayMs(reply, room.settings.messageCooldownMs);
      await new Promise((resolve) => setTimeout(resolve, extraDelay));

      const room2 = await store.getRoom(code);
      if (!room2 || room2.phase !== PHASES.CHAT) return;

      io.to(code).emit('ai:typing', { typing: false });
      const sentAt = Date.now();
      const message = {
        id: makePlayerId(),
        color: aiPlayer.color,
        playerId: aiPlayer.id,
        name: aiPlayer.nickname,
        text: reply,
        at: sentAt,
      };
      aiPlayer.lastMessageAt = sentAt;
      room2.messages.push(message);
      await store.saveRoom(room2);
      io.to(code).emit('chat:message', message);
    } finally {
      aiBusy.delete(code);
      aiTimers.delete(code);
    }
  }, 800 + Math.random() * 1200);

  aiTimers.set(code, timer);
}

export function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    registerDebateSocketHandlers(io, socket, store);

    socket.on('room:create', async ({ name, gameMode, sideALabel, sideBLabel, spectatorPassword }, ack) => {
      try {
        const mode = gameMode === 'debate' ? 'debate' : 'impostor';
        const impostorName = mode === 'impostor' ? parseHumanImpostorName(name) : null;
        const cleanName = (impostorName ?? String(name || '').trim()).slice(0, 24) || 'Host';
        const code = await createUniqueCode(store);
        const host = newPlayer({
          id: makePlayerId(),
          name: cleanName,
          socketId: socket.id,
          isHost: true,
          isHumanImpostor: impostorName !== null,
        });
        const room = newRoom({ code, host, gameMode: mode });

        if (mode === 'debate') {
          const labelA = String(sideALabel || '').trim().slice(0, 40) || 'Side A';
          const labelB = String(sideBLabel || '').trim().slice(0, 40) || 'Side B';
          const password = String(spectatorPassword || '').trim().slice(0, 40);
          if (!password) {
            return ack?.({ ok: false, error: 'Spectator password is required.' });
          }
          room.debate = newDebateState({ sideALabel: labelA, sideBLabel: labelB, spectatorPassword: password });
        }

        await store.saveRoom(room);

        socket.join(code);
        socket.data.playerId = host.id;
        socket.data.roomCode = code;

        ack?.({ ok: true, code, playerId: host.id, gameMode: mode });
        broadcastState(io, room);
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    });

    socket.on('room:join', async ({ code, name }, ack) => {
      const roomCode = String(code || '').trim().toUpperCase();
      const room = await store.getRoom(roomCode);
      if (!room) return ack?.({ ok: false, error: 'Room not found.' });

      const stillJoinable = room.gameMode === 'debate' ? room.debate.phase === 'picking' : room.phase === PHASES.LOBBY;
      if (!stillJoinable) return ack?.({ ok: false, error: 'Game already started.' });

      const impostorName = room.gameMode === 'debate' ? null : parseHumanImpostorName(name);
      const cleanName = (impostorName ?? String(name || '').trim()).slice(0, 24) || 'Player';
      if (room.players.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
        return ack?.({ ok: false, error: 'That name is taken in this room.' });
      }

      const player = newPlayer({
        id: makePlayerId(),
        name: cleanName,
        socketId: socket.id,
        isHumanImpostor: impostorName !== null,
      });
      room.players.push(player);
      await store.saveRoom(room);

      socket.join(roomCode);
      socket.data.playerId = player.id;
      socket.data.roomCode = roomCode;

      ack?.({ ok: true, code: roomCode, playerId: player.id });
      io.to(roomCode).emit('player:joined', { name: cleanName });
      broadcastState(io, room);
    });

    socket.on('room:start', async ({ code, chatDurationMs, messageCooldownMs }, ack) => {
      const room = await store.getRoom(code);
      if (!room) return ack?.({ ok: false, error: 'Room not found.' });
      if (socket.data.playerId !== room.hostId) return ack?.({ ok: false, error: 'Only the host can start.' });
      if (!canStart(room)) return ack?.({ ok: false, error: 'Need at least 3 players to start.' });

      room.settings = clampGameSettings({ chatDurationMs, messageCooldownMs });

      // Admin bypass: if a player joined with the "$_ai_" prefix, they ARE
      // the impostor (a human pretending to be the AI) — no synthetic
      // Groq-driven player is added, and maybeScheduleAIReply never fires
      // for this room since aiPlayerId stays unset.
      const humanImpostor = room.players.find((p) => p.isHumanImpostor);
      if (humanImpostor) {
        room.aiPlayerId = null;
      } else {
        const aiPlayer = newPlayer({ id: makePlayerId(), name: 'AI', socketId: null, isAI: true });
        room.players.push(aiPlayer);
        room.aiPlayerId = aiPlayer.id;
      }
      room.players = assignNicknamesAndColors(room.players);

      room.phase = PHASES.CHAT;
      room.chatEndsAt = Date.now() + room.settings.chatDurationMs;
      await store.saveRoom(room);

      ack?.({ ok: true });
      io.to(code).emit('phase:chat', { chatEndsAt: room.chatEndsAt });
      broadcastState(io, room);

      scheduleChatTimeout(io, code, room.settings.chatDurationMs);
    });

    socket.on('chat:send', async ({ text }, ack) => {
      const code = socket.data.roomCode;
      const room = code && (await store.getRoom(code));
      if (!room || room.phase !== PHASES.CHAT) return ack?.({ ok: false });

      const player = room.players.find((p) => p.id === socket.data.playerId);
      if (!player || !player.alive) return ack?.({ ok: false });

      const trimmed = String(text || '').trim().slice(0, MESSAGE_CHAR_LIMIT);
      if (!trimmed) return ack?.({ ok: false });

      const now = Date.now();
      const readyAt = player.lastMessageAt + room.settings.messageCooldownMs;
      if (now < readyAt) {
        return ack?.({ ok: false, error: 'cooldown', retryAt: readyAt });
      }

      player.lastMessageAt = now;

      const message = {
        id: makePlayerId(),
        playerId: player.id,
        name: player.nickname ?? player.name,
        color: player.color,
        text: trimmed,
        at: now,
      };
      room.messages.push(message);
      await store.saveRoom(room);

      io.to(code).emit('chat:message', message);
      ack?.({ ok: true, retryAt: now + room.settings.messageCooldownMs });

      maybeScheduleAIReply(io, code);
    });

    socket.on('room:callVote', async ({ code }, ack) => {
      const room = await store.getRoom(code);
      if (!room) return ack?.({ ok: false, error: 'Room not found.' });
      if (socket.data.playerId !== room.hostId) return ack?.({ ok: false, error: 'Only the host can call a vote.' });
      if (room.phase !== PHASES.CHAT) return ack?.({ ok: false, error: 'Not in chat phase.' });

      ack?.({ ok: true });
      await enterVotePhase(io, code);
    });

    socket.on('vote:cast', async ({ targetId }, ack) => {
      const code = socket.data.roomCode;
      const room = code && (await store.getRoom(code));
      if (!room || room.phase !== PHASES.VOTE) return ack?.({ ok: false });

      const voter = room.players.find((p) => p.id === socket.data.playerId);
      if (!voter || !voter.alive) return ack?.({ ok: false });
      if (!room.players.some((p) => p.id === targetId && p.alive)) {
        return ack?.({ ok: false, error: 'Invalid target.' });
      }

      room.votes[voter.id] = targetId;
      await store.saveRoom(room);

      ack?.({ ok: true });
      io.to(code).emit('vote:update', { voteCount: Object.keys(room.votes).length });

      if (allAliveHaveVoted(room)) {
        await finishVoting(io, code);
      }
    });

    socket.on('room:again', async ({ code }, ack) => {
      const room = await store.getRoom(code);
      if (!room) return ack?.({ ok: false, error: 'Room not found.' });
      if (socket.data.playerId !== room.hostId) return ack?.({ ok: false, error: 'Only the host can restart.' });

      room.phase = PHASES.LOBBY;
      room.players = room.players
        .filter((p) => !p.isAI)
        .map((p) => ({ ...p, alive: true, nickname: null, color: null, lastMessageAt: 0 }));
      room.messages = [];
      room.votes = {};
      room.aiPlayerId = null;
      room.chatEndsAt = null;
      room.voteEndsAt = null;
      await store.saveRoom(room);

      clearAiTimer(code);
      clearVoteTimer(code);
      clearChatTimer(code);
      ack?.({ ok: true });
      io.to(code).emit('phase:lobby');
      broadcastState(io, room);
    });

    socket.on('disconnect', async () => {
      const code = socket.data.roomCode;
      if (!code) return;
      const room = await store.getRoom(code);
      if (!room) return;

      const player = room.players.find((p) => p.id === socket.data.playerId);
      if (player) {
        player.connected = false;
        await store.saveRoom(room);
        broadcastState(io, room);
      }
    });
  });
}
