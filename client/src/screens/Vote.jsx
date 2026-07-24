import { useEffect, useState } from 'react';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import PlayerList from '../components/PlayerList.jsx';
import { socket } from '../socket.js';

export default function Vote({ room, playerId }) {
  const [selected, setSelected] = useState(null);
  const [voted, setVoted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(null);

  const votable = room.players.filter((p) => p.id !== playerId && p.alive !== false);

  useEffect(() => {
    if (!room.voteEndsAt) return;
    const tick = () => setSecondsLeft(Math.max(0, Math.round((room.voteEndsAt - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [room.voteEndsAt]);

  function cast() {
    if (!selected) return;
    socket.emit('vote:cast', { targetId: selected }, (res) => {
      if (res?.ok) setVoted(true);
    });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-lg p-8">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-3xl font-black">Who's the AI?</h2>
          {secondsLeft !== null && (
            <span className="font-black text-xl bg-mint border-[3px] border-ink rounded-full px-3 py-1 shadow-sm shrink-0 ml-3">
              0:{String(secondsLeft).padStart(2, '0')}
            </span>
          )}
        </div>
        <p className="font-medium text-ink/70 mb-6">
          {voted ? 'Vote cast — waiting for everyone else…' : 'Pick who you think is the impostor.'}
        </p>

        <PlayerList
          players={votable}
          hostId={room.hostId}
          selectable={!voted}
          selectedId={selected}
          onSelect={setSelected}
        />

        {!voted && (
          <Button className="w-full mt-8" disabled={!selected} onClick={cast}>
            Cast Vote
          </Button>
        )}

        <p className="text-sm text-ink/50 mt-4">{room.voteCount ?? 0} / {room.votersNeeded ?? 0} votes cast</p>
      </Card>
    </div>
  );
}
