// Tally votes cast so far and, once every alive player has voted, resolve
// the round: who got voted out, and whether that player was the AI.

// Only human players cast votes — the AI doesn't get a ballot, it's the
// suspect, not a voter.
export function allAliveHaveVoted(room) {
  const aliveHumans = room.players.filter((p) => p.alive && !p.isAI);
  return aliveHumans.every((p) => room.votes[p.id]);
}

export function tally(room) {
  const counts = {};
  for (const targetId of Object.values(room.votes)) {
    counts[targetId] = (counts[targetId] ?? 0) + 1;
  }
  return counts;
}

function isImpostor(player) {
  return player?.isAI === true || player?.isHumanImpostor === true;
}

// Resolves the vote: picks the highest-count target. Ties broken randomly
// (kept simple and transparent rather than a re-vote flow). Always reveals
// who the real impostor was, whether or not the vote landed on them — the
// round is over either way, so there's no more reason to hide it.
export function resolveVote(room) {
  const counts = tally(room);
  const entries = Object.entries(counts);
  if (entries.length === 0) return null;

  const maxVotes = Math.max(...entries.map(([, c]) => c));
  const topTargets = entries.filter(([, c]) => c === maxVotes).map(([id]) => id);
  const votedOutId = topTargets[Math.floor(Math.random() * topTargets.length)];

  const votedOutPlayer = room.players.find((p) => p.id === votedOutId);
  const wasAI = isImpostor(votedOutPlayer);

  const impostorPlayer = room.players.find(isImpostor);

  return {
    votedOutId,
    votedOutName: votedOutPlayer?.nickname ?? votedOutPlayer?.name ?? 'unknown',
    wasAI,
    counts,
    humansWin: wasAI,
    impostorId: impostorPlayer?.id ?? null,
    impostorName: impostorPlayer?.nickname ?? impostorPlayer?.name ?? 'unknown',
  };
}
