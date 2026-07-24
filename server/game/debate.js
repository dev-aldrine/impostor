// Debate game mode: host sets two side labels + a spectator password.
// Players pick a side, chat privately within their side to prepare, vote
// ready once 80% of that side agrees, then both sides get dropped into one
// shared debate chat for a final timed round. No winner is declared.

export const DEBATE_PHASES = Object.freeze({
  PICKING: 'picking', // lobby: players choosing sides
  PREP: 'prep', // per-side private chat + ready voting
  DEBATE: 'debate', // merged chat, both sides together
  ENDED: 'ended',
});

export const PREP_DURATION_MS_DEFAULT = 5 * 60 * 1000;
export const PREP_DURATION_MS_MIN = 1 * 60 * 1000;
export const PREP_DURATION_MS_MAX = 15 * 60 * 1000;

export const DEBATE_DURATION_MS_DEFAULT = 5 * 60 * 1000;
export const DEBATE_DURATION_MS_MIN = 1 * 60 * 1000;
export const DEBATE_DURATION_MS_MAX = 15 * 60 * 1000;

export const READY_QUORUM_RATIO = 0.8;

export function newDebateState({ sideALabel, sideBLabel, spectatorPassword }) {
  return {
    phase: DEBATE_PHASES.PICKING,
    sides: {
      A: { label: sideALabel, playerIds: [] },
      B: { label: sideBLabel, playerIds: [] },
    },
    spectatorPassword: String(spectatorPassword || '').trim(),
    prepMessages: { A: [], B: [] },
    debateMessages: [],
    readyVotes: { A: new Set(), B: new Set() },
    prepDurationMs: PREP_DURATION_MS_DEFAULT,
    debateDurationMs: DEBATE_DURATION_MS_DEFAULT,
    prepEndsAt: null,
    debateEndsAt: null,
  };
}

export function clampDebateSettings({ prepDurationMs, debateDurationMs }) {
  const prep = Math.min(
    PREP_DURATION_MS_MAX,
    Math.max(PREP_DURATION_MS_MIN, Number(prepDurationMs) || PREP_DURATION_MS_DEFAULT)
  );
  const debate = Math.min(
    DEBATE_DURATION_MS_MAX,
    Math.max(DEBATE_DURATION_MS_MIN, Number(debateDurationMs) || DEBATE_DURATION_MS_DEFAULT)
  );
  return { prepDurationMs: prep, debateDurationMs: debate };
}

export function sideOf(debate, playerId) {
  if (debate.sides.A.playerIds.includes(playerId)) return 'A';
  if (debate.sides.B.playerIds.includes(playerId)) return 'B';
  return null;
}

export function canStartDebate(debate) {
  return debate.sides.A.playerIds.length > 0 && debate.sides.B.playerIds.length > 0;
}

// True once at least READY_QUORUM_RATIO of a side's members have voted ready.
export function sideIsReady(debate, sideKey) {
  const members = debate.sides[sideKey].playerIds;
  if (members.length === 0) return true; // an empty side can't block anything
  const readyCount = members.filter((id) => debate.readyVotes[sideKey].has(id)).length;
  return readyCount / members.length >= READY_QUORUM_RATIO;
}

export function bothSidesReady(debate) {
  return sideIsReady(debate, 'A') && sideIsReady(debate, 'B');
}

export function publicDebateState(room) {
  const d = room.debate;
  const playerById = new Map(room.players.map((p) => [p.id, p]));
  const nameFor = (id) => {
    const p = playerById.get(id);
    return p?.nickname ?? p?.name ?? 'unknown';
  };

  return {
    phase: d.phase,
    sides: {
      A: {
        label: d.sides.A.label,
        players: d.sides.A.playerIds.map((id) => ({ id, name: nameFor(id) })),
        readyCount: d.readyVotes.A.size,
        readyNeeded: Math.ceil(d.sides.A.playerIds.length * READY_QUORUM_RATIO),
      },
      B: {
        label: d.sides.B.label,
        players: d.sides.B.playerIds.map((id) => ({ id, name: nameFor(id) })),
        readyCount: d.readyVotes.B.size,
        readyNeeded: Math.ceil(d.sides.B.playerIds.length * READY_QUORUM_RATIO),
      },
    },
    prepEndsAt: d.prepEndsAt,
    debateEndsAt: d.debateEndsAt,
    debateMessages: d.phase === DEBATE_PHASES.DEBATE || d.phase === DEBATE_PHASES.ENDED ? d.debateMessages : [],
  };
}
